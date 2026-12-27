import AppError from './src/errors/AppError'

const { setConfig } = require('./src/config/config')
const {
    logError,
    logInfo,
    logWarning,
    logDebug,
} = require('./src/logger/logger')
const { asyncHandler } = require('./src/middleware/asyncHandler')
const {
    errorHandler,
    initGlobalHandlers,
    gracefulHttpClose,
} = require('./src/middleware/errorHandler')
const {
    NotFound,
    Unauthorized,
    BadRequest,
    Conflict,
    TooManyRequests,
    InternalServerError,
    Forbidden,
    PaymentRequired,
    NotImplemented,
    BadGateway,
    ServiceUnavailable,
    UnprocessableContent,
    GatewayTimeout,
} = require('./src/presets/presets')

const Errors = {
    BadRequest,
    Unauthorized,
    PaymentRequired,
    Forbidden,
    NotFound,
    Conflict,
    UnprocessableContent,
    TooManyRequests,
    InternalServerError,
    NotImplemented,
    BadGateway,
    ServiceUnavailable,
    GatewayTimeout,
} satisfies Record<string, typeof AppError>

export {
    AppError,
    errorHandler,
    asyncHandler,
    initGlobalHandlers,
    gracefulHttpClose,
    logError,
    logInfo,
    logDebug,
    logWarning,
    Errors,
    setConfig,
}
