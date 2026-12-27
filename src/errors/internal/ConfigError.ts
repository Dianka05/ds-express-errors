import { CONFIG_CODES } from '../../constants/errorCodes'
import InternalError from './InternalError'

class ConfigAlreadySet extends InternalError {
    constructor(message: string, caller: Function) {
        super(message, CONFIG_CODES.CONFIG_ALREADY_SET, caller)
    }
}

class ConfigSettingMissing extends InternalError {
    constructor(message: string, caller: Function) {
        super(message, CONFIG_CODES.CONFIG_SETTING_MISSING, caller)
    }
}

class ConfigInvalid extends InternalError {
    constructor(message: string, caller: Function) {
        super(message, CONFIG_CODES.CONFIG_INVALID, caller)
    }
}

export { ConfigAlreadySet, ConfigInvalid, ConfigSettingMissing }
