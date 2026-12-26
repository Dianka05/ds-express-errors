/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

import { Request } from 'express'
import { AppError } from "../errors/AppError"

export interface ConfigOptions {
    req: Request
    isDev: boolean
}

type ErrorConstructor = new (...args: any[]) => Error;

export interface SequelizeErrorClasses {
  ValidationError?: ErrorConstructor;
  ForeignKeyConstraintError?: ErrorConstructor;
  UniqueConstraintError?: ErrorConstructor;
  OptimisticLockError?: ErrorConstructor;
  EmptyResultError?: ErrorConstructor;

  DatabaseError?: ErrorConstructor;
  TimeoutError?: ErrorConstructor;

  ConnectionError?: ErrorConstructor;
  ConnectionRefusedError?: ErrorConstructor;
  HostNotFoundError?: ErrorConstructor;
  HostNotReachableError?: ErrorConstructor;
  AccessDeniedError?: ErrorConstructor;
  ConnectionAcquireTimeoutError?: ErrorConstructor;
  ConnectionTimedOutError?: ErrorConstructor;
}

export interface PrismaErrorClasses {
  PrismaClientKnownRequestError?: ErrorConstructor;
  PrismaClientUnknownRequestError?: ErrorConstructor;
  PrismaClientRustPanicError?: ErrorConstructor;
  PrismaClientInitializationError?: ErrorConstructor;
  PrismaClientValidationError?: ErrorConstructor;
}


export interface ErrorClasses {
    Zod?: { ZodError: new (...args: any[]) => Error }
    Joi?: { ValidationError: new (...args: any[]) => Error }
    Sequelize?: SequelizeErrorClasses;
    Prisma?: PrismaErrorClasses;
}

export interface Logger {
    error(message: any, ...args: any[]): void
    warn(message: any, ...args: any[]): void
    info(message: any, ...args: any[]): void
    debug(message: any, ...args: any[]): void
} 

export interface ErrorMapper {
    (err: AppError | Error, req: Request): AppError | Error | undefined | null;
}

type NeedMappers = 'zod' | 'joi' | 'expressValidator' | 'mongoose' | 'prisma' | 'sequelize' | 'jwt'

export interface ErrorConfig {
    customLogger?: Logger | null
    customMappers?: ErrorMapper[]
    errorClasses?: ErrorClasses
    devEnvironments?: string[]
    needMappers?: NeedMappers[]
    maxLoggerRequests?: number
    formatError?: (err: AppError | Error, options: ConfigOptions) => any
}

export function setConfig(options: Partial<ErrorConfig>): void