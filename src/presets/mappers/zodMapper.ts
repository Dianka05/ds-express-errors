import { checkIsDebug, config } from '../../config/config'
import { logDebug } from '../../logger/logger'
import { BadRequest } from '../presets'
import { Request } from 'express'

const zodMapper = (err: any, req: Request) => {
    const zodErrorClass = config?.errorClasses?.Zod
    if (zodErrorClass && err instanceof zodErrorClass.ZodError) {
        return sendResponseForMappedError(err, req)
    }

    if (Array.isArray(err.issues) && err.issues[0]?.path) {
        return sendResponseForMappedError(err, req)
    }
}

const sendResponseForMappedError = (err: any, req: Request) => {
    const formattedMessages = getFormattedMessage(err)

    checkIsDebug() &&
        logDebug(`Zod validation error issues: ${formattedMessages}`, req)

    return BadRequest(`[Validation error]: ${formattedMessages}`)
}

const getFormattedMessage = (err: any) => {
    const formattedMessages = err.issues
        .map((issue: any) => {
            const path = issue.path.join('.')
            return `${path ? path + ': ' : ''}${issue.message}`
        })
        .join('; ')

    return formattedMessages
}

export default zodMapper
