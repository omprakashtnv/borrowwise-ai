import { Module } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { BorrowingService } from './lenders/borrowing.service';
import { BorrowingController } from './lenders/borrowing.controller';
import { ScenariosService } from './scenarios/scenarios.service';
import { ScenariosController } from './scenarios/scenarios.controller';
import { ChatService } from './ai/chat.service';
import { ChatController } from './ai/chat.controller';

@Module({
  controllers: [BorrowingController, ScenariosController, ChatController],
  providers: [PrismaService, BorrowingService, ScenariosService, ChatService],
})
export class AppModule {}
