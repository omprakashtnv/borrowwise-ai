import { Body, Controller, ForbiddenException, Get, Headers, Param, Post, Put, ServiceUnavailableException } from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { BorrowingService } from './borrowing.service';

@Controller()
export class BorrowingController {
  constructor(private readonly borrowing: BorrowingService) {}

  private assertAdminKey(adminKey: string | undefined): void {
    const expectedKey = process.env.LENDER_ADMIN_KEY;
    if (!expectedKey) throw new ServiceUnavailableException('Lender admin is not configured on the API server');
    const supplied = Buffer.from(adminKey || '');
    const expected = Buffer.from(expectedKey);
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      throw new ForbiddenException('A valid lender admin key is required');
    }
  }

  @Get('health')
  health() {
    return { status: 'ok' };
  }

  @Get('lenders')
  lenders() {
    return this.borrowing.lenders();
  }

  @Post('lenders')
  createLender(
    @Headers('x-admin-key') adminKey: string | undefined,
    @Body() lender: unknown,
  ) {
    this.assertAdminKey(adminKey);
    return this.borrowing.createLender(lender);
  }

  @Put('lenders/:id/rules')
  updateLenderRules(
    @Param('id') id: string,
    @Headers('x-admin-key') adminKey: string | undefined,
    @Body() rules: unknown,
  ) {
    this.assertAdminKey(adminKey);
    return this.borrowing.updateLenderRules(id, rules);
  }

  @Post('calculate')
  calculate(@Body() inputs: unknown) {
    return this.borrowing.calculate(inputs);
  }
}
