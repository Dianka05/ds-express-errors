import { config, checkLoggerExist, checkIsDev } from '../config/config'
import AppError from '../errors/AppError'
import { RateLimiters } from './types'
import { Request } from 'express'

let rateLimiters: RateLimiters
const MAX_REQUESTS: number = config?.maxLoggerRequests || (100 as const)

function logError(error: AppError | Error, req?: Request): void {
    const isLogAllowed = checkRateLimit()

    if (!isLogAllowed) return

    const isDevEnvironment = checkIsDev()
    const timestamp = getTimestamp()
    if (error) {
        const isOperational = error.isOperational || false
        const message = safeMessage(error.message) || 'Unknown error'
        const statusCode = error.statusCode || 'N/A'
        const stack = isDevEnvironment ? error.stack : undefined
        const code = error.code ? `[${error.code}]` : ''
        const name = error.name ?? code ?? ''

        const url = req?.originalUrl ? safeUrl(req.originalUrl) : ''

        if (checkLoggerExist()) {
            config.customLogger.error(error, {
                url: req?.originalUrl,
                method: req?.method,
                ...(req?.headers?.['x-request-id']
                    ? { requestId: req?.headers?.['x-request-id'] }
                    : {}),
            })
        } else {
            if (config.customLogger)
                console.warn(
                    `\x1b[33m[Logger is connected but not contain 'error']\x1b[0m`,
                )
            console.error(
                `\x1b[31m[${timestamp}] ${req?.method || ''} ${url} \nMESSAGE: ${message} \nStatusCode: ${statusCode} \n${stack ? `Stack: ${stack}` : ''} \nOperational: ${isOperational}\n \x1b[0m`,
            )
        }
    }
}

function logInfo(rawMessage: string): void {
    const isLogAllowed = checkRateLimit()

    if (!isLogAllowed) return

    const timestamp = getTimestamp()
    const message = safeMessage(rawMessage)

    if (checkLoggerExist()) {
        config.customLogger.info(message)
    } else {
        if (config.customLogger)
            console.warn(
                `\x1b[33m[Logger is connected but not contain 'info']\x1b[0m`,
            )
        console.log(`[${timestamp}] - [INFO]: ${message}`)
    }
}

function logWarning(rawMessage: string, req?: Request): void {
    const isLogAllowed = checkRateLimit()

    if (!isLogAllowed) return

    const timestamp = getTimestamp()

    const message = safeMessage(rawMessage)
    const url = req?.originalUrl ? safeUrl(req.originalUrl) : ''

    if (checkLoggerExist()) {
        config.customLogger.warn(message, {
            url: req?.originalUrl,
            method: req?.method,
            ...(req?.headers?.['x-request-id']
                ? { requestId: req?.headers?.['x-request-id'] }
                : {}),
        })
    } else {
        if (config.customLogger)
            console.warn(
                `\x1b[33m[Logger is connected but not contain 'warn']\x1b[0m`,
            )
        console.warn(
            `\x1b[33m[${timestamp}] - ${req?.method || ''} ${url} \n[WARNING]: ${message}\x1b[0m`,
        )
    }
}

function logDebug(rawMessage: string, req?: Request): void {
    const isLogAllowed = checkRateLimit()

    if (!isLogAllowed) return

    const timestamp = getTimestamp()

    const message = safeMessage(rawMessage)
    const url = req?.originalUrl ? safeUrl(req.originalUrl) : ''

    if (checkLoggerExist()) {
        config.customLogger.debug(message, {
            url: req?.originalUrl,
            method: req?.method,
            ...(req?.headers?.['x-request-id']
                ? { requestId: req?.headers?.['x-request-id'] }
                : {}),
        })
    } else {
        if (config.customLogger)
            console.warn(
                `\x1b[33m[Logger is connected but not contain 'debug']\x1b[0m`,
            )
        console.debug(
            `\x1b[34m[${timestamp}] - [DEBUG]: ${req?.method || ''} ${url} [Message]: ${message}\x1b[0m`,
        )
    }
}

const getTimestamp = (): string => {
    return new Date().toISOString()
}

const safeUrl = (url: string): string => {
    return url.replace(/[\x00-\x1F\x7F-\x9F]/g, '')
}

const safeMessage = (msg: string): string => {
    if (typeof msg !== 'string') return ''
    return msg.replace(/[\r\n]/g, '')
}

const checkRateLimit = (): boolean => {
    const now: number = performance.now()

    const WINDOW_SIZE_IN_MS: number = 60 * 1000

    if (!rateLimiters) {
        rateLimiters = {
            count: 1,
            startTime: now,
            hasWarned: false,
        }
        return true
    }

    const elapsed: number = now - rateLimiters.startTime

    if (elapsed < WINDOW_SIZE_IN_MS) {
        if (rateLimiters.count >= MAX_REQUESTS) {
            if (!rateLimiters.hasWarned) {
                rateLimiters.hasWarned = true
                console.log(
                    '\x1b[33m [WARNING]: TOO MANY logs REQUESTS \x1b[0m',
                )
                return false
            }
            return false
        } else if (rateLimiters.count < MAX_REQUESTS) {
            rateLimiters.count++
            return true
        }
    } else {
        rateLimiters.count = 1
        rateLimiters.startTime = now
        rateLimiters.hasWarned = false
        return true
    }

    return true
}

export { logError, logInfo, logWarning, logDebug }
