import HttpStatus from '../constants/httpStatus';
import AppError from '../errors/AppError';

function BadRequest(message: string = "Bad Request") {
    return new AppError(message, HttpStatus.BAD_REQUEST, true)
}
function Unauthorized(message: string = "Unauthorized") {
    return new AppError(message, HttpStatus.UNAUTHORIZED, true)
}

function PaymentRequired(message: string = "Payment Required") {
    return new AppError(message, HttpStatus.PAYMENT_REQUIRED, true)
}

function Forbidden(message: string = "Forbidden") {
    return new AppError(message, HttpStatus.FORBIDDEN, true)
}

function NotFound(message: string = "Not Found") {
    return new AppError(message, HttpStatus.NOT_FOUND, true)
}

function Conflict(message: string = "Conflict") {
    return new AppError(message, HttpStatus.CONFLICT, true)
}
// nww
function UnprocessableContent(message: string = "Unprocessable Content") {
    return new AppError(message, HttpStatus.UNPROCESSABLE_CONTENT, true)
}

function TooManyRequests(message: string = "Too Many Requests") {
    return new AppError(message, HttpStatus.TOO_MANY_REQUESTS, true)
}

function InternalServerError(message: string = "Internal Server Error", isOperational: boolean = false) {
    return new AppError(message, HttpStatus.INTERNAL_SERVER_ERROR, isOperational)
}

function NotImplemented(message: string = "Not Implemented") {
    return new AppError(message, HttpStatus.NOT_IMPLEMENTED, true)
}

function BadGateway(message: string = "Bad Gateway") {
    return new AppError(message, HttpStatus.BAD_GATEWAY, true)
}

function ServiceUnavailable(message: string = "Service Unavailable") {
    return new AppError(message, HttpStatus.SERVICE_UNAVAILABLE, true)
}

function GatewayTimeout(message: string = "Gateway Timeout") {
    return new AppError(message, HttpStatus.GATEWAY_TIMEOUT, true)
}

type PresetErrorsFn = (message?: string) => AppError

const presetErrors: Record<string, PresetErrorsFn> = {
    // 400
    'BadRequest': BadRequest,
    
    // 401
    'Unauthorized': Unauthorized,

    // 402
    'PaymentRequired': PaymentRequired,
    
    // 403
    'Forbidden': Forbidden,
    'ForbiddenError': Forbidden,

    // 404
    'NotFound': NotFound,
    'NotFoundError': NotFound,
    
    // 409 (uused)
    'Conflict': Conflict,
    'ConflictError': Conflict,

    //422
    'UnprocessableContent': UnprocessableContent,
    
    // 429
    'TooManyRequests': TooManyRequests,
    'TooManyRequestsError': TooManyRequests,
    'RateLimitError': TooManyRequests,
    
    // 500
    'MongoServerError': InternalServerError,

    // 501
    'NotImplemented': NotImplemented,

    // 502
    'BadGateway': BadGateway,

    // 503
    'ServiceUnavailable': ServiceUnavailable    
}

export {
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
    presetErrors
}