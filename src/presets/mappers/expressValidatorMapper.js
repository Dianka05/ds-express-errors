/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

const { UnprocessableContent, BadRequest } = require("../presets")

const expressValidatorMapper = (err, req, isDevEnvironment) => {
    const isExpressValidatorError = (err) =>
       err?.errors && Array.isArray(err.errors)

    if (isExpressValidatorError(err)) {
        const { errors, message } = err
    
        const fError = Array.isArray(errors) ? errors[0] : null

        const {type, value, msg, path, nestedErrors  } = fError || {}

        const isFieldValidationError = type === types.field
        const isAlternativeValidationError = type === types.alternative
        const isGroupedAlternativeValidationError = type === types.alternative_grouped
        const isUnknownFieldsError = type === types.unknown_fields

        const outputMessage = msg || message
        
        let _errors = ''

        if (nestedErrors && nestedErrors.length > 0) {
                _errors = nestedErrors?.map(nestedError => {
                    if (isUnknownFieldsError) {
                        if (isDevEnvironment) {
                            return `path: ${nestedError[0]?.path}; location: ${nestedError[0]?.location}; value: ${nestedError[0]?.value}`
                        } else return nestedError[0]?.path
                    }
                    return `${nestedError[0]?.path}`
                }).join('; ')
        } else if (path) {
            _errors = path
        } else {
            _errors = ''
        }
    
        if (isFieldValidationError || isAlternativeValidationError || isGroupedAlternativeValidationError) {
            return UnprocessableContent(isDevEnvironment ? outputMessage + `: ${(_errors || value) || ('')}` : outputMessage + ': ' + _errors)
        }
    
        if (isUnknownFieldsError ) {
            return BadRequest(outputMessage + ': ' + _errors)
        }

    }
}

const types = {
    field: 'field', //422
    alternative: 'alternative',  //422
    alternative_grouped: 'alternative_grouped',  //422
    unknown_fields: 'unknown_fields'  //400
}

module.exports = {expressValidatorMapper}