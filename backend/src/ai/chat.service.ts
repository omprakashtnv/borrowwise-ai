import { BadRequestException, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { BorrowingResult, ScenarioInputs } from '../calculator/calculator';
import { BorrowingService } from '../lenders/borrowing.service';
import { parseInputs } from '../common/parse-inputs';
import { PrismaService } from '../prisma/prisma.service';

type ResponseItem = { type: string; name?: string; arguments?: unknown; id?: string; call_id?: string; content?: { type?: string; text?: string }[] };
type ModelResponse = {
  steps?: ResponseItem[];
  output_text?: string;
  status?: string;
  usage?: {
    total_input_tokens?: number;
    total_output_tokens?: number;
    total_tool_use_tokens?: number;
    total_thought_tokens?: number;
    total_tokens?: number;
  };
};
type AiCallLog = {
  promptVersion: string;
  model: string;
  toolsCalled: string[];
  responseTimeMs: number;
  inputTokens?: number;
  outputTokens?: number;
  toolUseTokens?: number;
  thoughtTokens?: number;
  totalTokens?: number;
  estimatedCostUsd?: number;
  outcome: string;
  httpStatus?: number;
};
type Evidence = {
  label: string;
  changes: Partial<ScenarioInputs>;
  lenders: {
    lenderName: string;
    baseline: number;
    revised: number;
    difference: number;
    limitApplied: BorrowingResult['limitApplied'];
    monthlyRepayment: number;
    expensesUsed: number;
    monthlySurplus: number;
    servicingLimit: number;
    dtiLimit: number;
  }[];
};

const numericKeys = [
  'dependants', 'netMonthlyIncome', 'grossAnnualIncome', 'monthlyRentalIncome',
  'declaredMonthlyExpenses', 'existingMonthlyRepayments', 'existingLoanBalances',
  'creditCardLimits', 'loanTermYears',
] as const;

const changeProperties: Record<string, object> = {
  applicantType: { type: ['string', 'null'], enum: ['single', 'couple', null] },
};
for (const key of numericKeys) changeProperties[key] = { type: ['number', 'null'] };

const calculationTool = {
  type: 'function',
  name: 'calculate_borrowing_power',
  description: 'Calculate verified baseline and what-if borrowing results for this client. Use null for every unchanged input. Call once for baseline or multiple times for different what-if scenarios.',
  parameters: {
    type: 'object',
    properties: {
      label: { type: 'string', description: 'Short label such as Current scenario or Car loan paid off' },
      changes: { type: 'object', properties: changeProperties, required: ['applicantType', ...numericKeys], additionalProperties: false },
    },
    required: ['label', 'changes'],
    additionalProperties: false,
  },
};

const instructions = `You are a broker-facing borrowing comparison assistant. Only explain this scenario's lender calculations or compare a hypothetical change to its inputs. Do not give personal financial advice, tell someone whether to buy a property, or answer unrelated questions. For out-of-scope requests, reply with exactly OUT_OF_SCOPE and do not call tools. For any in-scope question, call calculate_borrowing_power before answering. Use the tool for all numbers and never do arithmetic yourself. Call multiple times if comparing several possible changes. In your final text, explain the reason in plain English without writing any digits, amounts, percentages, or calculations; the application will display verified figures separately. Never claim approval or eligibility.`;
const promptVersion = 'borrowwise-chat-v1';

function getChanges(value: unknown): Partial<ScenarioInputs> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid tool arguments');
  const raw = value as Record<string, unknown>;
  const changes: Partial<ScenarioInputs> = {};
  if (raw.applicantType !== null && raw.applicantType !== undefined
    && raw.applicantType !== 'single' && raw.applicantType !== 'couple') {
    throw new Error('Invalid applicantType change');
  }
  if (raw.applicantType === 'single' || raw.applicantType === 'couple') changes.applicantType = raw.applicantType;
  for (const key of numericKeys) {
    const changed = raw[key];
    if (changed === null || changed === undefined) continue;
    if (typeof changed !== 'number' || !Number.isFinite(changed)) throw new Error(`Invalid ${key} change`);
    (changes as unknown as Record<string, number>)[key] = changed;
  }
  return changes;
}

async function requestModel(
  input: unknown[],
  writeLog: (entry: AiCallLog) => Promise<void>,
): Promise<ModelResponse> {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!key || !model) throw new ServiceUnavailableException('AI chat is not configured. The calculator is still available.');
  let response: Response | undefined;
  let responseTimeMs = 0;
  for (let attempt = 0; attempt < 3; attempt++) {
    const startedAt = Date.now();
    try {
      response = await fetch('https://generativelanguage.googleapis.com/v1/interactions', {
        method: 'POST',
        headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, input, tools: [calculationTool], store: false }),
        signal: AbortSignal.timeout(60000),
      });
    } catch (error) {
      await writeLog({ promptVersion, model, toolsCalled: [], responseTimeMs: Date.now() - startedAt, outcome: 'network_error' });
      throw error;
    }
    responseTimeMs = Date.now() - startedAt;
    if (response.status !== 503 || attempt === 2) break;
    await writeLog({ promptVersion, model, toolsCalled: [], responseTimeMs, outcome: 'http_error', httpStatus: response.status });
    const delayMs = 1000 * (2 ** attempt) + Math.floor(Math.random() * 250);
    console.warn(`[Gemini] HTTP 503; retrying after ${delayMs}ms (${attempt + 1}/2).`);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  if (!response) throw new Error('Gemini request did not return a response');
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({})) as { error?: { message?: unknown; status?: unknown } };
    const providerMessage = typeof errorBody.error?.message === 'string'
      ? errorBody.error.message.replace(/[\r\n\t]+/g, ' ').slice(0, 300)
      : 'No provider error message returned';
    await writeLog({ promptVersion, model, toolsCalled: [], responseTimeMs, outcome: 'http_error', httpStatus: response.status });
    console.error(`[Gemini] HTTP ${response.status}${typeof errorBody.error?.status === 'string' ? ` ${errorBody.error.status}` : ''}: ${providerMessage}`);
    throw new ServiceUnavailableException('AI chat is temporarily unavailable. The calculator is still available.');
  }
  let result: ModelResponse;
  try {
    result = await response.json() as ModelResponse;
  } catch (error) {
    await writeLog({ promptVersion, model, toolsCalled: [], responseTimeMs, outcome: 'invalid_response', httpStatus: response.status });
    throw error;
  }
  const usage = result.usage || {};
  const inputTokens = usage.total_input_tokens;
  const outputTokens = usage.total_output_tokens;
  const toolUseTokens = usage.total_tool_use_tokens;
  const thoughtTokens = usage.total_thought_tokens;
  const inputRateSetting = process.env.GEMINI_INPUT_COST_PER_1M_USD;
  const outputRateSetting = process.env.GEMINI_OUTPUT_COST_PER_1M_USD;
  const inputRate = inputRateSetting ? Number(inputRateSetting) : Number.NaN;
  const outputRate = outputRateSetting ? Number(outputRateSetting) : Number.NaN;
  const estimatedCostUsd = Number.isFinite(inputRate) && Number.isFinite(outputRate)
    && inputTokens !== undefined && outputTokens !== undefined
    ? (((inputTokens + (toolUseTokens || 0)) * inputRate)
      + ((outputTokens + (thoughtTokens || 0)) * outputRate)) / 1_000_000
    : undefined;
  await writeLog({
    promptVersion,
    model,
    toolsCalled: (result.steps || []).filter((step) => step.type === 'function_call')
      .map((step) => step.name || 'unknown'),
    responseTimeMs,
    inputTokens,
    outputTokens,
    toolUseTokens,
    thoughtTokens,
    totalTokens: usage.total_tokens,
    estimatedCostUsd,
    outcome: 'success',
    httpStatus: response.status,
  });
  return result;
}

function answerText(response: ModelResponse): string {
  if (typeof response.output_text === 'string') return response.output_text.trim();
  return (response.steps || []).filter((item) => item.type === 'text')
    .flatMap((item) => item.content || []).map((item) => item.text || '').join(' ').trim();
}

@Injectable()
export class ChatService {
  constructor(private readonly borrowing: BorrowingService, private readonly prisma: PrismaService) {}

  private async writeAiCallLog(entry: AiCallLog): Promise<void> {
    try {
      await this.prisma.$executeRaw`
        INSERT INTO "AiCallLog" (
          "id", "promptVersion", "model", "toolsCalled", "responseTimeMs",
          "inputTokens", "outputTokens", "toolUseTokens", "thoughtTokens", "totalTokens",
          "estimatedCostUsd", "outcome", "httpStatus"
        ) VALUES (
          ${randomUUID()}, ${entry.promptVersion}, ${entry.model}, CAST(${JSON.stringify(entry.toolsCalled)} AS JSONB),
          ${entry.responseTimeMs}, ${entry.inputTokens ?? null}, ${entry.outputTokens ?? null},
          ${entry.toolUseTokens ?? null}, ${entry.thoughtTokens ?? null}, ${entry.totalTokens ?? null},
          ${entry.estimatedCostUsd ?? null}, ${entry.outcome}, ${entry.httpStatus ?? null}
        )
      `;
    } catch (error) {
      console.warn(`[AI telemetry] Could not persist call log: ${error instanceof Error ? error.message.slice(0, 200) : 'Unknown error'}`);
    }
  }

  async ask(body: unknown): Promise<{ answer: string; evidence: Evidence[] }> {
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BadRequestException('Request must be an object');
    const raw = body as Record<string, unknown>;
    const question = raw.question;
    if (typeof question !== 'string' || question.trim().length < 3 || question.length > 500) {
      throw new BadRequestException('Question must be 3–500 characters');
    }
    if (/\b(should|would you recommend|do you recommend|is it wise to)\b[\s\S]{0,100}\b(buy|purchase|invest|borrow|choose a lender|take the loan)\b/i.test(question)) {
      return { answer: 'I can explain this borrowing comparison and calculate changes to this scenario, but I cannot give personal financial advice.', evidence: [] };
    }
    const baseInputs = parseInputs(raw.inputs);
    const evidence: Evidence[] = [];
    const input: unknown[] = [{ type: 'user_input', content: [{
      type: 'text', text: `Assistant rules: ${instructions}\n\nCurrent scenario inputs: ${JSON.stringify(baseInputs)}\nQuestion: ${question.trim()}`,
    }] }];

    try {
      for (let round = 0; round < 3; round++) {
        const response = await requestModel(input, (entry) => this.writeAiCallLog(entry));
        const calls = (response.steps || []).filter((item) => item.type === 'function_call');
        if (response.status && response.status !== 'completed'
          && !(response.status === 'requires_action' && calls.length > 0)) {
          throw new Error(`Incomplete model response (${response.status})`);
        }
        if (calls.length === 0) {
          if (!evidence.length) {
            return { answer: answerText(response) === 'OUT_OF_SCOPE'
              ? 'I can explain this borrowing comparison and calculate changes to this scenario, but I cannot give personal financial advice or answer unrelated questions.'
              : 'I could not verify an answer with the calculator. Please try asking about a lender result or a specific change.', evidence: [] };
          }
          const text = answerText(response);
          return { answer: /\d|[$%]/.test(text) || !text
            ? 'Here is the verified calculator comparison for your question.' : text,
            evidence };
        }
        if (calls.length + evidence.length > 8) throw new Error('Tool call limit exceeded');
        input.push(...(response.steps || []));
        for (const call of calls) {
          const callId = call.id || call.call_id;
          if (call.name !== 'calculate_borrowing_power' || !callId || !call.arguments) throw new Error('Unexpected tool call');
          const args = (typeof call.arguments === 'string' ? JSON.parse(call.arguments) : call.arguments) as { label?: unknown; changes?: unknown };
          const changes = getChanges(args.changes);
          const baseline = await this.borrowing.calculate(baseInputs);
          const revised = await this.borrowing.calculate({ ...baseInputs, ...changes });
          const item: Evidence = {
            label: typeof args.label === 'string' ? args.label.slice(0, 80) : 'Comparison',
            changes,
            lenders: revised.results.map((result, index) => ({
              lenderName: result.lenderName,
              baseline: baseline.results[index].maximumBorrowing,
              revised: result.maximumBorrowing,
              difference: result.maximumBorrowing - baseline.results[index].maximumBorrowing,
              limitApplied: result.limitApplied,
              monthlyRepayment: result.monthlyRepayment,
              expensesUsed: result.expensesUsed,
              monthlySurplus: result.monthlySurplus,
              servicingLimit: result.servicingLimit,
              dtiLimit: result.dtiLimit,
            })),
          };
          evidence.push(item);
          input.push({ type: 'function_result', name: call.name, call_id: callId,
            result: [{ type: 'text', text: JSON.stringify(item) }] });
        }
      }
      throw new Error('Tool round limit exceeded');
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      const reason = error instanceof Error ? `${error.name}: ${error.message}` : 'Unknown error';
      console.error(`[Chat] Request failed: ${reason.replace(/[\r\n\t]+/g, ' ').slice(0, 300)}`);
      throw new ServiceUnavailableException('AI chat is temporarily unavailable. The calculator is still available.');
    }
  }
}
