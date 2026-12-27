import { GLOBAL_HANDLER_CODES } from '../../constants/errorCodes'
import InternalError from './InternalError'

class GlobalHandlerAlreadySet extends InternalError {
    constructor(message: string, caller: Function) {
        super(message, GLOBAL_HANDLER_CODES.GLOBAL_HANDLER_ALREADY_SET, caller)
    }
}

class GlobalHandlerInvalid extends InternalError {
    constructor(message: string, caller: Function) {
        super(message, GLOBAL_HANDLER_CODES.GLOBAL_HANDLER_INVALID, caller)
    }
}

class GlobalHandlerSettingMissing extends InternalError {
    constructor(message: string, caller: Function) {
        super(
            message,
            GLOBAL_HANDLER_CODES.GLOBAL_HANDLER_SETTING_MISSING,
            caller,
        )
    }
}

export {
    GlobalHandlerAlreadySet,
    GlobalHandlerInvalid,
    GlobalHandlerSettingMissing,
}
