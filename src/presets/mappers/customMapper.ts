import { Request } from 'express'
import AppError from '../../errors/AppError'
import { config } from '../../config/config'
import { logWarning } from '../../logger/logger'

const customMapper = (err: AppError | Error, req?: Request) => {
    if (config.customMappers && config.customMappers.length > 0) {
        for (const mapper of config.customMappers) {
            try {
                const mapperFunc = mapper(err, req)

                if (mapperFunc instanceof Promise) {
                    logWarning(
                        `Custom mapper returned a Promise - async not supported!`,
                        req,
                    )
                    break
                } else if (mapperFunc) return mapperFunc
            } catch (error) {
                logWarning(`Custom mapper failed: ${error}`)
            }
        }
    }
}

export default customMapper
