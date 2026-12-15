import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLapDto } from './dto/create-lap.dto';
import { UpdateLapDto } from './dto/update-lap.dto';

// Semua query lewat Prisma Client yang mengirim nilai sebagai parameter (bukan string SQL),
// sehingga aman dari SQL Injection. Semua query juga dibatasi userId: pengguna hanya bisa
// melihat dan mengubah lap miliknya sendiri.
@Injectable()
export class LapsService {
  constructor(private prisma: PrismaService) {}

  findAll(userId: string) {
    return this.prisma.lap.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async findOne(userId: string, id: string) {
    const lap = await this.prisma.lap.findFirst({ where: { id, userId } });
    if (!lap) throw new NotFoundException('Lap tidak ditemukan');
    return lap;
  }

  create(userId: string, dto: CreateLapDto) {
    return this.prisma.lap.create({ data: { ...dto, userId } });
  }

  async update(userId: string, id: string, dto: UpdateLapDto) {
    await this.findOne(userId, id);
    return this.prisma.lap.update({ where: { id }, data: dto });
  }

  async remove(userId: string, id: string) {
    await this.findOne(userId, id);
    await this.prisma.lap.delete({ where: { id } });
    return { deleted: true };
  }
}
