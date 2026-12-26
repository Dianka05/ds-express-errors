/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

const safeStringify = (obj) => {
    try {
        return JSON.stringify(obj, (key, value) => 
            typeof value === 'bigint' 
                ? value.toString()
                : value 
            )
    } catch (error) {
        return `Unserializable Object ${error.message}`
    }
}

module.exports = { safeStringify }