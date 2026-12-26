const safeStringify = (obj: unknown): string => {
    try {
        const result = JSON.stringify(obj, (_key, value: unknown) => 
            typeof value === 'bigint' 
                ? value.toString()
                : value 
            )
        return result ?? String(obj)
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error)
        return `Unserializable Object ${message}`
    }
}

export default safeStringify