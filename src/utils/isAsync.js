/*!
 * ds-express-errors
 * Copyright (c) 2025-2026 Diana Stoyka
 * SPDX-License-Identifier: Zlib
 * https://github.com/Dianka05/ds-express-errors
 */

function isAsync(fn) {
   return fn.constructor.name === 'AsyncFunction';
}

module.exports = isAsync