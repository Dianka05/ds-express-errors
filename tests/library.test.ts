process.env.NODE_ENV = 'development'
import { resetSetConfigCalled } from '../src/config/config'
import AppError from '../src/errors/AppError'
import { asyncHandler, errorHandler, Errors } from './../index.d'

global.console.error = jest.fn()
global.console.warn = jest.fn()
global.console.log = jest.fn()
global.console.debug = jest.fn()

describe('DS Express Errors Library', () => {
    beforeAll(() => {
        process.env.DEBUG = 'true'
        resetSetConfigCalled()
    })
    describe('AppError & Presets', () => {
        test('should create AppError correctly', () => {
            const err = new AppError('Test Error', 418, false)
            expect(err.message).toBe('Test Error')
            expect(err.statusCode).toBe(418)
            expect(err.isOperational).toBe(false)
        })

        test('BadRequest preset creates correct error', () => {
            const err = Errors.BadRequest('Bad input')
            expect(err).toBeInstanceOf(AppError)
            expect(err.statusCode).toBe(400)
            expect(err.message).toBe('Bad input')
            expect(err.isOperational).toBe(true)
        })

        test('InternalServerError defaults', () => {
            const err = Errors.InternalServerError()
            expect(err.statusCode).toBe(500)
            expect(err.isOperational).toBe(false)
        })
    })

    describe('asyncHandler Middleware', () => {
        test('should call next with error if promise rejects', async () => {
            const error = new Error('Async Boom')
            const failingFn = async () => {
                throw error
            }

            const req = {}
            const res = {}
            const next = jest.fn()

            await asyncHandler(failingFn)(req, res, next)

            expect(next).toHaveBeenCalledWith(error)
        })

        test('should NOT call next if promise resolves', async () => {
            const successFn = async (req, res, next) => {
                return 'Success'
            }
            const req = {}
            const res = {}
            const next = jest.fn()

            await asyncHandler(successFn)(req, res, next)
            expect(next).not.toHaveBeenCalled()
        })
    })

    describe('errorHandler Middleware', () => {
        let req, res, next

        beforeEach(() => {
            req = { method: 'GET', originalUrl: '/test' }
            res = {
                status: jest.fn().mockReturnThis(),
                json: jest.fn(),
            }
            next = jest.fn()
        })

        test('should handle AppError correctly', () => {
            const error = new AppError('Custom Error', 400, true)

            errorHandler(error, req, res, next)

            expect(res.status).toHaveBeenCalledWith(400)
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: 'fail',
                    message: 'Custom Error',
                    stack: expect.any(String),
                }),
            )
        })

        test('should map generic Error to 500', () => {
            const error = new Error('Random Crash')

            errorHandler(error, req, res, next)

            expect(res.status).toHaveBeenCalledWith(500)
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: 'error',
                    message: 'Random Crash',
                }),
            )
        })

        test('should handle Zod validation error', () => {
            const zodError = {
                name: 'ZodError',
                issues: [
                    {
                        path: ['user', 'email'],
                        message: 'Invalid email address',
                    },
                    {
                        path: ['age'],
                        message: 'Too small',
                    },
                ],
            }

            errorHandler(zodError, req, res, next)

            expect(res.status).toHaveBeenCalledWith(400)
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: 'fail',
                    message: expect.stringContaining(
                        '[Validation error]: user.email: Invalid email address; age: Too small',
                    ),
                }),
            )
        })

        test('should handle Joi validation error', () => {
            const joiError = {
                isJoi: true,
                name: 'ValidationError',
                details: [
                    {
                        message: '"password" is required',
                        path: ['password'],
                    },
                ],
            }

            errorHandler(joiError, req, res, next)

            expect(res.status).toHaveBeenCalledWith(400)
            expect(res.json).toHaveBeenCalledWith(
                expect.objectContaining({
                    status: 'fail',
                    message: expect.stringContaining('password is required'),
                }),
            )
        })

        describe('Mongoose Errors Handling', () => {
            test('should handle Mongoose validation error', () => {
                const mongooseValidationError = {
                    name: 'ValidationError',
                    message: 'User validation failed',
                    errors: {
                        email: {
                            name: 'ValidatorError',
                            message: 'Email is required',
                            kind: 'required',
                            path: 'email',
                            value: '',
                        },
                        age: {
                            name: 'ValidatorError',
                            message: 'Age must be a number',
                            kind: 'Number',
                            path: 'age',
                            value: 'abc',
                        },
                    },
                }

                errorHandler(mongooseValidationError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        status: 'fail',
                        message: expect.stringContaining(
                            'Email is required = [Value]: \"\"; Age must be a number = [Value]: \"abc\"',
                        ),
                    }),
                )
            })
            test('should map Mongoose duplicate key error (code 11000)', () => {
                const mongooseError = {
                    name: 'MongoError',
                    code: 11000,
                    keyValue: { email: 'test@test.com' },
                }

                errorHandler(mongooseError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(409)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Duplicate field value',
                        ),
                    }),
                )
            })
            test('should map Mongoose Cast Error', () => {
                const mongooseCastError = {
                    name: 'CastError',
                    message:
                        'Cast to Number failed for value "abc" at path "age"',
                    kind: 'Number',
                    value: 'abc',
                    path: 'age',
                    reason: {},
                }

                errorHandler(mongooseCastError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'CastError: Cast to Number failed for value \"abc\" at path \"age\"',
                        ),
                    }),
                )
            })
        })

        describe('Sequilize Errors Handling', () => {
            test('should map Sequelize Foreign Key Error', () => {
                const sequelizeForeignKeyError = {
                    name: 'SequelizeForeignKeyConstraintError',
                    message:
                        'insert or update on table violates foreign key constraint',
                    fields: ['userId'],
                    table: 'Orders',
                    index: 'orders_userId_fkey',
                    reltype: 'foreign key',
                }

                errorHandler(sequelizeForeignKeyError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(409)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'SequelizeForeignKeyConstraintError: Fields: \"userId\"; insert or update on table violates foreign key constraint',
                        ),
                    }),
                )
            })
            test('should map Sequelize Unique Error', () => {
                const sequelizeUniqueError = {
                    name: 'SequelizeUniqueConstraintError',
                    message: 'email must be unique',
                    errors: [
                        {
                            message: 'email must be unique',
                            type: 'unique violation',
                            path: 'email',
                            value: 'user@example.com',
                            origin: 'DB',
                        },
                    ],
                    fields: {
                        email: 'user@example.com',
                    },
                }

                errorHandler(sequelizeUniqueError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(409)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'SequelizeUniqueConstraintError: email must be unique',
                        ),
                    }),
                )
            })
            test('should map Sequelize Optimistic Lock Error', () => {
                const sequelizeOptimisticError = {
                    name: 'SequelizeOptimisticLockError',
                    message: 'Attempted to update stale instance',
                    modelName: 'User',
                    values: { version: 2 },
                }

                errorHandler(sequelizeOptimisticError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(409)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'SequelizeOptimisticLockError: Model: User; Values:',
                        ),
                    }),
                )
            })

            test('should map Sequelize Empty Result Error', () => {
                const sequelizeEmptyResultError = {
                    name: 'SequelizeEmptyResultError',
                    message: 'No result found for query',
                }

                errorHandler(sequelizeEmptyResultError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(404)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'SequelizeEmptyResultError: No result found for query',
                        ),
                    }),
                )
            })

            test('should map Sequelize Database Error', () => {
                const sequelizeDatabaseError = {
                    name: 'SequelizeDatabaseError',
                    message: 'syntax error at or near "FROM"',
                    sql: 'SELECT * FROM',
                    parent: {
                        code: '42601',
                    },
                }

                errorHandler(sequelizeDatabaseError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(500)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'SequelizeDatabaseError: SQL: SELECT * FROM',
                        ),
                    }),
                )
            })

            test('should map Sequelize Connection Error', () => {
                const sequelizeConnectionError = {
                    name: 'SequelizeConnectionError',
                    message: 'Connection refused',
                }

                errorHandler(sequelizeConnectionError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(503)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'SequelizeConnectionError: Connection refused',
                        ),
                    }),
                )
            })

            test('should map Sequelize Timeout Error', () => {
                const sequelizeTimeoutError = {
                    name: 'SequelizeTimeoutError',
                    message: 'Query timed out',
                }

                errorHandler(sequelizeTimeoutError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(504)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'SequelizeTimeoutError: Query timed out',
                        ),
                    }),
                )
            })

            test('should map Sequelize Validation Error', () => {
                const sequelizeValidationError = {
                    name: 'SequelizeValidationError',
                    message: 'Validation error',
                    errors: [
                        {
                            message: 'email must be unique',
                            type: 'unique violation',
                            path: 'email',
                            value: 'test@example.com',
                            origin: 'DB',
                            instance: undefined,
                            validatorKey: 'not_unique',
                        },
                        {
                            message: 'Age must be an integer',
                            type: 'Validation error',
                            path: 'age',
                            value: 'abc',
                            origin: 'FUNCTION',
                            validatorKey: 'isInt',
                        },
                    ],
                }

                errorHandler(sequelizeValidationError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'SequelizeValidationError: email must be unique; Age must be an integer',
                        ),
                    }),
                )
            })
        })

        describe('Prisma Error Handler', () => {
            test('should map Prisma P2000 Error', () => {
                const prismaError = {
                    code: 'P2000',
                    clientVersion: '5.0.0',
                    message: 'Value too long for column: `name`',
                    meta: { target: 'name' },
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            "The provided value for the column is too long for the column's type: Value too long for column: `name`",
                        ),
                    }),
                )
            })

            test('should map Prisma P2001 Error', () => {
                const prismaError = {
                    code: 'P2001',
                    clientVersion: '5.0.0',
                    message: 'Record does not exist',
                    meta: { target: 'User' },
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(404)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Record does not exist: target: User',
                        ),
                    }),
                )
            })

            test('should map Prisma P2002 Error', () => {
                const prismaError = {
                    code: 'P2002',
                    clientVersion: '5.0.0',
                    message:
                        'Unique constraint failed on the fields: (`email`, `age`)',
                    meta: { target: ['email', 'age'] },
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(409)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Unique constraint failed: Target: [email; age]',
                        ),
                    }),
                )
            })

            test('should map Prisma P2003 Error', () => {
                const prismaError = {
                    code: 'P2003',
                    clientVersion: '5.0.0',
                    message: 'Foreign key constraint failed',
                    meta: { field_name: 'userId' },
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Foreign key constraint failed: Field Name: userId',
                        ),
                    }),
                )
            })

            test('should map Prisma P2005 Error', () => {
                const prismaError = {
                    code: 'P2005',
                    clientVersion: '5.0.0',
                    message:
                        "The value stored in the database for the field is invalid for the field's type",
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            "The value stored in the database for the field is invalid for the field's type",
                        ),
                    }),
                )
            })

            test('should map Prisma P2006 Error', () => {
                const prismaError = {
                    code: 'P2006',
                    clientVersion: '5.0.0',
                    message: 'The provided value for the field is not valid',
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'The provided value for the field is not valid',
                        ),
                    }),
                )
            })

            test('should map Prisma P2007 Error', () => {
                const prismaError = {
                    code: 'P2007',
                    clientVersion: '5.0.0',
                    message: 'Data validation error',
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Data validation error',
                        ),
                    }),
                )
            })

            test('should map Prisma P2011 Error', () => {
                const prismaError = {
                    code: 'P2011',
                    clientVersion: '5.0.0',
                    message: 'Null constraint violation',
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Null constraint violation',
                        ),
                    }),
                )
            })

            test('should map Prisma P2027 Error', () => {
                const prismaError = {
                    code: 'P2027',
                    clientVersion: '5.0.0',
                    message:
                        'Multiple errors occurred on the database during query execution',
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(500)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Multiple errors occurred on the database during query execution',
                        ),
                    }),
                )
            })

            test('should map Prisma P2014 Error', () => {
                const prismaError = {
                    code: 'P2014',
                    clientVersion: '5.0.0',
                    message: 'Required relation violation',
                    meta: { relation: 'posts' },
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Required relation violation: relation: posts',
                        ),
                    }),
                )
            })

            test('should map Prisma P2015 Error', () => {
                const prismaError = {
                    code: 'P2015',
                    clientVersion: '5.0.0',
                    message: 'A related record could not be found',
                    meta: { relation: 'profile' },
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(404)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'A related record could not be found: relation: profile',
                        ),
                    }),
                )
            })

            test('should map Prisma P2021 Error', () => {
                const prismaError = {
                    code: 'P2021',
                    clientVersion: '5.7.0',
                    message:
                        'The table `User` does not exist in the current database.',
                    meta: { table: 'User' },
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(500)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Table does not exist: The table `User` does not exist in the current database.',
                        ),
                    }),
                )
            })

            test('should map Prisma P2022 Error', () => {
                const prismaError = {
                    code: 'P2022',
                    clientVersion: '5.7.0',
                    message:
                        'The column `age` does not exist in the current database.',
                    meta: { column: 'age' },
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(500)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Column does not exist: The column `age` does not exist in the current database.',
                        ),
                    }),
                )
            })

            test('should map Prisma P2025 Error', () => {
                const prismaError = {
                    code: 'P2025',
                    clientVersion: '5.7.0',
                    message:
                        'An operation failed because it depends on one or more records that were required but not found.',
                    meta: { cause: 'Record to update not found.' },
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(404)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'An operation failed because it depends on one or more records that were required but not found: cause: Record to update not found.',
                        ),
                    }),
                )
            })

            test('should map Prisma P1001 Error', () => {
                const prismaError = {
                    code: 'P1001',
                    clientVersion: '5.7.0',
                    message: 'Cannot reach database',
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(503)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Cannot reach database',
                        ),
                    }),
                )
            })

            test('should map Prisma P1002 Error', () => {
                const prismaError = {
                    code: 'P1002',
                    clientVersion: '5.7.0',
                    message: 'Database timeout',
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(503)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining('Database timeout'),
                    }),
                )
            })

            test('should map Prisma P1003 Error', () => {
                const prismaError = {
                    code: 'P1003',
                    clientVersion: '5.7.0',
                    message: 'Database does not exist',
                }

                errorHandler(prismaError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(500)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Database does not exist',
                        ),
                    }),
                )
            })
        })

        describe('Prisma Error Handler - Production', () => {
            const originalNodeEnv = process.env.NODE_ENV

            beforeAll(() => {
                process.env.NODE_ENV = 'production'
            })

            afterAll(() => {
                process.env.NODE_ENV = originalNodeEnv
            })

            test.each([
                ['P2000', 400, 'Invalid input value'],
                ['P2001', 404, 'Resource not found'],
                ['P2002', 409, 'Resource already exists'],
                ['P2003', 400, 'Invalid reference'],
                ['P2005', 400, 'Invalid data'],
                ['P2006', 400, 'Invalid input value'],
                ['P2007', 400, 'Invalid request data'],
                ['P2011', 400, 'Required value is missing'],
                ['P2014', 400, 'Invalid relation'],
                ['P2015', 404, 'Requested resource not found'],
                ['P2025', 404, 'Requested resource not found'],
                ['P2027', 500, 'Internal server error'],
                ['P2021', 500, 'Internal server error'],
                ['P2022', 500, 'Internal server error'],
                ['P1001', 503, 'Service unavailable'],
                ['P1002', 503, 'Service unavailable'],
                ['P1003', 500, 'Internal server error'],
            ])(
                'should map Prisma %s error in production',
                (code, status, message) => {
                    const prismaError = {
                        code,
                        clientVersion: '5.7.0',
                        message: 'Sensitive Prisma error details',
                        meta: {
                            target: ['email', 'age'],
                            field_name: 'userId',
                            relation: 'posts',
                            table: 'User',
                            column: 'age',
                            cause: 'Record to update not found.',
                        },
                    }

                    errorHandler(prismaError, req, res, next)

                    expect(res.status).toHaveBeenCalledWith(status)
                    expect(res.json).toHaveBeenCalledWith(
                        expect.objectContaining({
                            message: expect.stringContaining(message),
                        }),
                    )
                },
            )
        })

        describe('Express Validator Error Handler', () => {
            test('should map Express-Validator `FieldValidationError` Error', () => {
                const expressValidatorError = {
                    errors: [
                        {
                            type: 'field',
                            location: 'body',
                            path: 'email',
                            value: 'invalid-email',
                            msg: 'Invalid value',
                        },
                    ],
                }
                errorHandler(expressValidatorError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(422)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Invalid value: email',
                        ),
                    }),
                )
            })

            test('should map Express-Validator `AlternativeValidationError` Error', () => {
                const expressValidatorError = {
                    errors: [
                        {
                            type: 'alternative',
                            msg: 'Invalid value(s)',
                            nestedErrors: [
                                [
                                    {
                                        type: 'field',
                                        path: 'phone',
                                        msg: 'Invalid value',
                                    },
                                ],
                                [
                                    {
                                        type: 'field',
                                        path: 'email',
                                        msg: 'Invalid value',
                                    },
                                ],
                            ],
                        },
                    ],
                }

                errorHandler(expressValidatorError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(422)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Invalid value(s): phone; email',
                        ),
                    }),
                )
            })

            test('should map Express-Validator `GroupedAlternativeValidationError` Error', () => {
                const expressValidatorError = {
                    errors: [
                        {
                            type: 'alternative_grouped',
                            msg: 'Invalid value',
                            nestedErrors: [
                                [{ type: 'field', path: 'phone' }],
                                [{ type: 'field', path: 'email' }],
                            ],
                        },
                    ],
                }

                errorHandler(expressValidatorError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(422)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Invalid value: phone; email',
                        ),
                    }),
                )
            })

            test('should map Express-Validator `UnknownFieldsError` Error', () => {
                const expressValidatorError = {
                    errors: [
                        {
                            type: 'unknown_fields',
                            msg: 'Unknown field(s)',
                            nestedErrors: [
                                [
                                    {
                                        path: 'extraField',
                                        location: 'body',
                                        value: 'someValue',
                                    },
                                ],
                            ],
                        },
                    ],
                }

                errorHandler(expressValidatorError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Unknown field(s): path: extraField; location: body; value: someValue',
                        ),
                    }),
                )
            })
        })

        describe('Express Validator Error Handler - Production', () => {
            const originalNodeEnv = process.env.NODE_ENV

            beforeAll(() => {
                process.env.NODE_ENV = 'production'
            })

            afterAll(() => {
                process.env.NODE_ENV = originalNodeEnv
            })

            test('should map Express-Validator `FieldValidationError` Error in production', () => {
                const expressValidatorError = {
                    errors: [
                        {
                            type: 'field',
                            location: 'body',
                            path: 'email',
                            value: 'invalid-email',
                            msg: 'Invalid value',
                        },
                    ],
                }

                errorHandler(expressValidatorError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(422)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Invalid value: email',
                        ),
                    }),
                )
            })

            test('should map Express-Validator `AlternativeValidationError` Error in production', () => {
                const expressValidatorError = {
                    errors: [
                        {
                            type: 'alternative',
                            msg: 'Invalid value(s)',
                            nestedErrors: [
                                [
                                    {
                                        type: 'field',
                                        path: 'phone',
                                        msg: 'Invalid value',
                                    },
                                ],
                                [
                                    {
                                        type: 'field',
                                        path: 'email',
                                        msg: 'Invalid value',
                                    },
                                ],
                            ],
                        },
                    ],
                }

                errorHandler(expressValidatorError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(422)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Invalid value(s): phone; email',
                        ),
                    }),
                )
            })

            test('should map Express-Validator `GroupedAlternativeValidationError` Error in production', () => {
                const expressValidatorError = {
                    errors: [
                        {
                            type: 'alternative_grouped',
                            msg: 'Invalid value',
                            nestedErrors: [
                                [{ type: 'field', path: 'phone' }],
                                [{ type: 'field', path: 'email' }],
                            ],
                        },
                    ],
                }

                errorHandler(expressValidatorError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(422)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Invalid value: phone; email',
                        ),
                    }),
                )
            })

            test('should map Express-Validator `UnknownFieldsError` Error in production', () => {
                const expressValidatorError = {
                    errors: [
                        {
                            type: 'unknown_fields',
                            msg: 'Unknown field(s)',
                            nestedErrors: [
                                [
                                    {
                                        path: 'extraField',
                                        location: 'body',
                                        value: 'someValue',
                                    },
                                ],
                            ],
                        },
                    ],
                }

                errorHandler(expressValidatorError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Unknown field(s): extraField',
                        ),
                    }),
                )

                expect(res.json).not.toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining('someValue'),
                    }),
                )
            })
        })

        describe('Syntax Error', () => {
            test('should map JSON parse error to 400', () => {
                const error = new SyntaxError(
                    'Unexpected token \'<\', "<HTML><HEA"... is not valid JSON',
                )

                errorHandler(error, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Unexpected token \'\u003C\', "\u003CHTML\u003E\u003CHEA"... is not valid JSON',
                        ),
                    }),
                )
            })

            test('should map SyntaxError to 500', () => {
                const error = new SyntaxError("Unexpected token ':'")

                errorHandler(error, req, res, next)

                expect(res.status).toHaveBeenCalledWith(500)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            "Unexpected token ':'",
                        ),
                    }),
                )
            })
        })

        describe('Production Mode Security', () => {
            const { setConfig } = require('../src/config/config')

            beforeAll(() => {
                process.env.NODE_ENV = 'production'
                resetSetConfigCalled()
                setConfig({ devEnvironments: ['dev', 'development'] })
            })

            afterAll(() => {
                process.env.NODE_ENV = 'development'
            })

            test('should hide stack trace in production', () => {
                const error = new Error('Secret Database Info')
                errorHandler(error, req, res, next)

                expect(res.json).toHaveBeenCalledWith(
                    expect.not.objectContaining({
                        url: expect.anything(),
                        method: expect.anything(),
                        stack: expect.anything(),
                    }),
                )
            })

            test('should hide detailed Mongoose cast errors in production', () => {
                const mongooseCastError = {
                    name: 'CastError',
                    errors: {
                        email: {
                            message: 'Invalid value provided',
                            value: 'sensitive_data',
                        },
                    },
                }
                errorHandler(mongooseCastError, req, res, next)

                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: 'Invalid value provided',
                    }),
                )
            })

            test('should return safe message in prod mode for Sequelize Foreign Key Error', () => {
                const sequelizeForeignKeyError = {
                    name: 'SequelizeForeignKeyConstraintError',
                    message:
                        'insert or update on table violates foreign key constraint',
                    fields: ['userId'],
                    table: 'Orders',
                    index: 'orders_userId_fkey',
                    reltype: 'foreign key',
                }

                errorHandler(sequelizeForeignKeyError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(409)
                expect(res.json).toHaveBeenCalledWith({
                    message: 'Invalid reference',
                    status: 'fail',
                })
            })

            test('should return safe message in prod mode for Sequelize Unique Error', () => {
                const sequelizeUniqueError = {
                    name: 'SequelizeUniqueConstraintError',
                    message: 'email must be unique',
                    errors: [
                        {
                            message: 'email must be unique',
                            type: 'unique violation',
                            path: 'email',
                            value: 'user@example.com',
                        },
                    ],
                }

                errorHandler(sequelizeUniqueError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(409)
                expect(res.json).toHaveBeenCalledWith({
                    message: 'Resource already exists',
                    status: 'fail',
                })
            })

            test('should return safe message in prod mode for Sequelize Validation Error', () => {
                const sequelizeValidationError = {
                    name: 'SequelizeValidationError',
                    message: 'Validation error',
                    errors: [{ message: 'email is invalid' }],
                }

                errorHandler(sequelizeValidationError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(400)
                expect(res.json).toHaveBeenCalledWith({
                    message: 'email is invalid',
                    status: 'fail',
                })
            })

            test('should return safe message in prod mode for Sequelize Database Error', () => {
                const sequelizeDatabaseError = {
                    name: 'SequelizeDatabaseError',
                    message: 'syntax error',
                    sql: 'SELECT * FROM',
                    parent: { code: '42601' },
                }

                errorHandler(sequelizeDatabaseError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(500)
                expect(res.json).toHaveBeenCalledWith({
                    message: 'Database error occurred',
                    status: 'error',
                })
            })
        })

        describe('JWT (JSON Web Token)', () => {
            test('should map JsonWebTokenError to 401 Unauthorized', () => {
                const jwtError = {
                    name: 'JsonWebTokenError',
                    message: 'invalid token',
                }

                errorHandler(jwtError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(401)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            '[JsonWebTokenError]: invalid token',
                        ),
                    }),
                )
            })

            test('should map TokenExpiredError to 401', () => {
                const expiredError = {
                    name: 'TokenExpiredError',
                    message: 'jwt expired',
                }
                errorHandler(expiredError, req, res, next)
                expect(res.status).toHaveBeenCalledWith(401)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            '[TokenExpiredError]: jwt expired',
                        ),
                    }),
                )
            })
        })

        describe('Library tests', () => {
            const { Errors } = require('../index')

            test('should handle non-object errors gracefully', () => {
                const stringError = 'I am just a string'

                errorHandler(stringError, req, res, next)

                expect(res.status).toHaveBeenCalledWith(500)
                expect(res.json).toHaveBeenCalledWith(
                    expect.objectContaining({
                        message: expect.stringContaining(
                            'Non-object error received',
                        ),
                    }),
                )
            })

            test.each([
                ['BadRequest', 400],
                ['Unauthorized', 401],
                ['PaymentRequired', 402],
                ['Forbidden', 403],
                ['NotFound', 404],
                ['Conflict', 409],
                ['UnprocessableContent', 422],
                ['TooManyRequests', 429],
                ['InternalServerError', 500],
                ['NotImplemented', 501],
                ['BadGateway', 502],
                ['ServiceUnavailable', 503],
                ['GatewayTimeout', 504],
            ])(
                'Errors.%s should return status %i',
                (methodName, statusCode) => {
                    const err = Errors[methodName]('Test')
                    expect(err.statusCode).toBe(statusCode)
                },
            )
        })
    })
})
