import { Unauthorized } from '../presets'
import { Request } from 'express'

const jwtMapper = (err: any, req: Request, isDevEnvironment: boolean) => {
    const { name, message } = err

    if (name === 'JsonWebTokenError') {
        return Unauthorized(
            isDevEnvironment
                ? `[JsonWebTokenError]: ${message}`
                : 'Session expired. Please log in again.',
        )
    }
    if (name === 'TokenExpiredError') {
        return Unauthorized(
            isDevEnvironment
                ? `[TokenExpiredError]: ${message}`
                : 'Authentication token has expired',
        )
    }
    if (name === 'NotBeforeError') {
        return Unauthorized(
            isDevEnvironment
                ? `[NotBeforeError]: ${message}`
                : 'Invalid token visualization.',
        )
    }
    if (name === 'UnauthorizedError') {
        return Unauthorized(
            isDevEnvironment
                ? `[UnauthorizedError]: ${message}`
                : 'Access denied.',
        )
    }
}

export default jwtMapper
