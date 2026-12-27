import { NextFunction, Request, Response } from 'express'
import AppError from '../errors/AppError'

export interface GlobalHandlerOptions {
    exitOnUnhandledRejection?: boolean
    exitOnUncaughtException?: boolean
    onCrash?: (error: any, signal?: AbortSignal) => Promise<void> | void
    onShutdown?: (signal?: AbortSignal) => Promise<void> | void
    closeServer?: (signal?: AbortSignal) => Promise<void> | void
    maxTimeout?: number
}

export type GracefulHttpClose = (
    server: any,
) => (signal?: AbortSignal) => Promise<void>

export type ErrorHandler = (
    err: Error | AppError,
    req: Request,
    res: Response,
    next: NextFunction,
) => void

export type InitGlobalHandlers = (options?: GlobalHandlerOptions) => void
