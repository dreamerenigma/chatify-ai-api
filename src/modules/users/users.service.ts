import * as argon2 from 'argon2';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { ForbiddenException } from '@nestjs/common';
import type { FirebaseUser } from '../auth/interfaces/firebase-user.interface.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    try {
      return await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          displayName: dto.displayName?.trim(),
        },
        select: {
          id: true,
          email: true,
          displayName: true,
          avatarUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('Email is already registered');
      }

      throw error;
    }
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        email: true,
        displayName: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id);

    return this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.displayName !== undefined && {
          displayName: dto.displayName.trim(),
        }),
        ...(dto.avatarUrl !== undefined && {
          avatarUrl: dto.avatarUrl,
        }),
      },
      select: {
        id: true,
        email: true,
        displayName: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    return this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: { id: true, email: true, deletedAt: true },
    });
  }

  async findOrCreateByFirebaseUid(firebaseUser: FirebaseUser) {
    const email = firebaseUser.emailVerified && firebaseUser.email ? firebaseUser.email.trim().toLowerCase() : null;
    const existingUser = await this.prisma.user.findUnique({
      where: { firebaseUid: firebaseUser.uid },
      select: { id: true, deletedAt: true },
    });

    if (existingUser?.deletedAt) {
      throw new ForbiddenException('User account is deleted');
    }

    try {
      return await this.prisma.user.upsert({
        where: {
          firebaseUid: firebaseUser.uid,
        },
        update: {
          ...(email && { email }),
          ...(firebaseUser.name && {
            displayName: firebaseUser.name,
          }),
          ...(firebaseUser.picture && {
            avatarUrl: firebaseUser.picture,
          }),
        },
        create: {
          firebaseUid: firebaseUser.uid,
          email,
          displayName: firebaseUser.name,
          avatarUrl: firebaseUser.picture,
        },
        select: {
          id: true,
          firebaseUid: true,
          email: true,
          displayName: true,
          avatarUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('This email is already associated with another account');
      }

      throw error;
    }
  }
}
