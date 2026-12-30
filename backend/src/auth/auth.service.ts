import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  username: true,
  raceNumber: true,
  team: true,
  favoriteCar: true,
  favoriteGame: true,
  bio: true,
  avatarPreset: true,
  createdAt: true,
} as const;

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email sudah terdaftar');

    // Password di-hash dengan bcrypt (10 salt rounds); yang tersimpan hanya hash.
    const hash = await bcrypt.hash(dto.password, 10);
    return this.prisma.user.create({
      data: { email: dto.email, username: dto.username, password: hash },
      select: USER_PUBLIC_SELECT,
    });
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    const ok = user ? await bcrypt.compare(dto.password, user.password) : false;
    // Pesan sama untuk email salah dan password salah agar tidak membocorkan akun yang ada.
    if (!user || !ok) throw new UnauthorizedException('Email atau password salah');

    const accessToken = await this.jwt.signAsync({ sub: user.id, email: user.email });
    const publicUser = {
      id: user.id,
      email: user.email,
      username: user.username,
      raceNumber: user.raceNumber,
      team: user.team,
      favoriteCar: user.favoriteCar,
      favoriteGame: user.favoriteGame,
      bio: user.bio,
      avatarPreset: user.avatarPreset,
      createdAt: user.createdAt,
    };
    return { accessToken, user: publicUser };
  }

  me(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: USER_PUBLIC_SELECT,
    });
  }

  updateProfile(userId: string, dto: UpdateProfileDto) {
    const data: Record<string, string | number | null | undefined> = {};
    if (dto.username !== undefined) data.username = dto.username.trim();
    if (dto.raceNumber !== undefined) data.raceNumber = dto.raceNumber;
    if (dto.team !== undefined) data.team = dto.team?.trim() || null;
    if (dto.favoriteCar !== undefined) data.favoriteCar = dto.favoriteCar?.trim() || null;
    if (dto.favoriteGame !== undefined) data.favoriteGame = dto.favoriteGame?.trim() || null;
    if (dto.bio !== undefined) data.bio = dto.bio?.trim() || null;
    if (dto.avatarPreset !== undefined) data.avatarPreset = dto.avatarPreset?.trim() || null;

    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: USER_PUBLIC_SELECT,
    });
  }
}
