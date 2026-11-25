class InternalError extends Error {
    code: string = 'ERR_DS_EXPRESS_ERRORS_INTERNAL'

    constructor(message: string, code: string, caller: Function) {
        super(message)
        this.name = this.constructor.name
        this.code = code

        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, caller || this.constructor)
        }
    }
}

export default InternalError;