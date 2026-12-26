/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

const { getConfig } = require("../../config/config");
const { checkIsDebug } = require("../../config/config");
const HttpStatus = require("../../constants/httpStatus");
const { logDebug } = require("../../logger/logger");
const { BadRequest, Conflict, NotFound, ServiceUnavailable, InternalServerError } = require("../presets");

const prismaMapper = (err, req, isDevEnvironment) => {
    //
    const prismaClass = getConfig()?.errorClasses?.Prisma;

    if (prismaClass) {
      return sendResponseForMappedError(prismaClass, err, req, isDevEnvironment)
    }

    // If config errorClasses NOT defined
    const code = err.code ?? err.errorCode;

    const isPrisma = (err.clientVersion && typeof err.clientVersion === 'string')
      || (err?.name && err?.name.startsWith('Prisma'))
      || (code && /^P\d{4}$/.test(code))

    if(isPrisma) {
        const {target, field_name } = err.meta || {}
        
        let formattedDetail;

        if (Array.isArray(target)) 
          formattedDetail = `Target: [${target.join('; ')}]`
        
        else if (typeof field_name === 'string') 
          formattedDetail = `Field Name: ${field_name}`

        else if (err.meta) {
          formattedDetail 
            = err.message.includes(prismaCodes[err.code]?.dev) 
              ? Object.entries(err.meta).map(([key, value]) => `${key}: ${value}`).join("; ")
              : err.message
        }

        else formattedDetail = "Unknown Prisma error detail";

        const hasCode = Boolean(code)
        const formattedMessage = `${hasCode ? prismaCodes[code]?.dev : ''}: ${formattedDetail}`

        checkIsDebug() && logDebug(`Prisma error: ${formattedMessage}`, req)

        const prismaError = prismaCodes[code]

        if (prismaError) {
            const handler = prismaCodeToHttpHandler[prismaError.status]

            if (handler) {
                return handler(isDevEnvironment ? formattedMessage : prismaError.prod)
            }
        }

    }
}

// If config errorClasses defined
const sendResponseForMappedError = (prisma, err, req, isDevEnvironment) => {
    const { message } = err
    let formattedDetail;

    const textFn = message.match(/`([^`]+)`/)

    if (err.meta) {
      formattedDetail 
        = Object.entries(err.meta).map(([key, value]) => `{ ${key}: ${value} }`).join("; ")
    }
    else if (!err.meta && message) formattedDetail = message
    else formattedDetail = "Unknown Prisma error detail";
    const code = err?.code || err?.errorCode
    const hasCode = Boolean(code)
    const formattedMessage = `${hasCode ? prismaCodes[code]?.dev : ''}: ${formattedDetail} \n${textFn ? `${err instanceof prisma.PrismaClientInitializationError ? 'Host: ' : 'Operation:'} \`${textFn[1]}\`` : ''}`
    const prismaError = prismaCodes[code]

    if (prismaError) {
      const handler = prismaCodeToHttpHandler[prismaError.status]

      if (handler) {
        return handler(isDevEnvironment ? `Prisma ${code}: [${err.name}] ${formattedMessage}` : prismaError.prod)
      }
    }
}

const prismaCodeToHttpHandler = {
  [HttpStatus.NOT_FOUND]: NotFound,
  [HttpStatus.CONFLICT]: Conflict,
  [HttpStatus.BAD_REQUEST]: BadRequest,
  [HttpStatus.INTERNAL_SERVER_ERROR]: InternalServerError,
  [HttpStatus.SERVICE_UNAVAILABLE]: ServiceUnavailable,
}

const prismaCodes = {
  P2000: { dev: "The provided value for the column is too long for the column's type", prod: 'Invalid input value', status: HttpStatus.BAD_REQUEST },
  P2001: { dev: 'Record does not exist', prod: 'Resource not found', status: HttpStatus.NOT_FOUND },
  P2002: { dev: 'Unique constraint failed', prod: 'Resource already exists', status: HttpStatus.CONFLICT },
  P2003: { dev: 'Foreign key constraint failed', prod: 'Invalid reference', status: HttpStatus.BAD_REQUEST },
  
  //nwa
  P2005: { dev: "The value stored in the database for the field is invalid for the field's type", prod: 'Invalid data', status: HttpStatus.BAD_REQUEST },
  P2006: { dev: "The provided value for the field is not valid", prod: 'Invalid input value', status: HttpStatus.BAD_REQUEST },
  P2007: { dev: "Data validation error", prod: 'Invalid request data', status: HttpStatus.BAD_REQUEST },
  P2011: { dev: "Null constraint violation", prod: 'Required value is missing', status: HttpStatus.BAD_REQUEST },
  P2027: { dev: "Multiple errors occurred on the database during query execution", prod: 'Internal server error', status: HttpStatus.INTERNAL_SERVER_ERROR },
  
  
  P2014: { dev: 'Required relation violation', prod: 'Invalid relation', status: HttpStatus.BAD_REQUEST },
  P2015: { dev: 'A related record could not be found', prod: 'Requested resource not found', status: HttpStatus.NOT_FOUND },
  P2025: { dev: 'An operation failed because it depends on one or more records that were required but not found', prod: 'Requested resource not found', status: HttpStatus.NOT_FOUND },

  P2021: { dev: 'Table does not exist', prod: 'Internal server error', status: HttpStatus.INTERNAL_SERVER_ERROR },
  P2022: { dev: 'Column does not exist', prod: 'Internal server error', status: HttpStatus.INTERNAL_SERVER_ERROR },
  P1001: { dev: 'Cannot reach database', prod: 'Service unavailable', status: HttpStatus.SERVICE_UNAVAILABLE },
  P1002: { dev: 'Database timeout', prod: 'Service unavailable', status: HttpStatus.SERVICE_UNAVAILABLE },
  P1003: { dev: 'Database does not exist', prod: 'Internal server error', status: HttpStatus.INTERNAL_SERVER_ERROR },
}




module.exports = {prismaMapper}