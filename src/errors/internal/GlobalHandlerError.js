/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

const { GLOBAL_HANDLER_CODES } = require("../../constants/errorCodes")
const InternalError = require("./InternalError")

class GlobalHandlerAlreadySet extends InternalError {
    constructor(message, caller) {
        super(message, GLOBAL_HANDLER_CODES.GLOBAL_HANDLER_ALREADY_SET, caller)
    }
}

class GlobalHandlerInvalid extends InternalError {
    constructor(message, caller) {
        super(message, GLOBAL_HANDLER_CODES.GLOBAL_HANDLER_INVALID, caller)
    }
}

class GlobalHandlerSettingMissing extends InternalError {
    constructor(message, caller) {
        super(message, GLOBAL_HANDLER_CODES.GLOBAL_HANDLER_SETTING_MISSING, caller)
    }
}

module.exports = {GlobalHandlerAlreadySet, GlobalHandlerInvalid, GlobalHandlerSettingMissing}