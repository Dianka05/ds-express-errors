import { BadRequest, Conflict } from '../presets'
import safeStringify from '../../utils/safeStringify'
import { Request } from 'express'

const mongooseMapper = (err: any, req: Request, isDevEnvironment: boolean) => {
    const { name, code } = err

    if (code === 11000 || code === 11001) {
        //MONGOOSE
        return Conflict(
            `Duplicate field value entered${isDevEnvironment ? ': ' + safeStringify(err.keyValue).replace(/"/g, '') : ''}`,
        )
    } else if (name === 'ValidationError' && err.errors) {
        const { errors } = err
        const formattedMessage = Object.values(errors)
            .map((e: any) => {
                return `${e.message} = [Value]: "${e.value}"`
            })
            .join('; ')
        const formattedMessageProd = Object.values(errors)
            .map((e: any) => {
                return e.message
            })
            .join('; ')
        return BadRequest(
            `${isDevEnvironment ? formattedMessage : formattedMessageProd}`,
        )
    } else if (name === 'CastError') {
        return BadRequest(
            `${isDevEnvironment ? `${name}: ` + err.message : 'Invalid value provided'}`,
        )
    }
}

export default mongooseMapper
