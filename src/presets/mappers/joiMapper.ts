import { checkIsDebug, config } from '../../config/config';
import { logDebug } from '../../logger/logger';
import { BadRequest } from '../presets';
import { Request } from 'express';

const joiMapper = (err: any, req: Request) => {
    const joiErrorClass = config?.errorClasses?.Joi;
    if (joiErrorClass && err instanceof joiErrorClass.ValidationError) {
        return sendResponseForMappedError(err, req)
    }

    if (err.isJoi === true && Array.isArray(err.details)) {
        return sendResponseForMappedError(err, req)
    }
}

const sendResponseForMappedError = (err: any, req: Request) => {
    const formattedMessage = getFormattedMessage(err)
            
    checkIsDebug() && logDebug(`Joi validation error details: ${formattedMessage}`, req)

    return BadRequest('[Validation Error]: ' + formattedMessage);
}

const getFormattedMessage = (err: any) => {
    const formattedMessages = err.details
    .map((detail: any) => detail.message.replace(/"/g, ''))
    .join('; ')

    return formattedMessages
}


export default joiMapper