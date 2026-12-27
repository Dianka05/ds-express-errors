import { BadRequest } from '../presets'
import HttpStatus from '../../constants/httpStatus'

const nameMapper = (err, req, isDevEnvironment) => {
    const { name, message } = err

    if (name === 'CastError' && !isDevEnvironment) {
        return BadRequest(`Invalid value for field: ${err.path}`)
    }

    if (name === 'SyntaxError') {
        const isBadRequestCode =
            err.status === HttpStatus.BAD_REQUEST ||
            err.statusCode === HttpStatus.BAD_REQUEST
        const isJsonError = message.includes('JSON')
        if (isBadRequestCode || isJsonError) {
            return BadRequest(
                isDevEnvironment ? message : 'Invalid JSON format',
            )
        }
    }
}

export default nameMapper
