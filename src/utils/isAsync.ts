function isAsync(fn: unknown): boolean {
    return typeof fn === 'function' && fn.constructor?.name === 'AsyncFunction'
}

export default isAsync
