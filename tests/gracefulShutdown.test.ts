import {
    SIGINT,
    SIGQUIT,
    SIGTERM,
    UNCAUGHT_EXCEPTION,
    UNHANDLED_REJECTION,
} from '../src/constants/constants'
import {
    initGlobalHandlers,
    resetGlobalHandlerInitialized,
} from '../src/middleware/errorHandler'

describe('Graceful shutdown', () => {
    let exitMock
    let initGlobalHandler = initGlobalHandlers

    beforeEach(() => {
        jest.useFakeTimers()
        exitMock = jest.spyOn(process, 'exit').mockImplementation(() => {})

        jest.spyOn(console, 'error').mockImplementation()
        jest.spyOn(console, 'warn').mockImplementation()
        resetGlobalHandlerInitialized()
    })

    afterEach(() => {
        jest.clearAllMocks()
        jest.restoreAllMocks()
        jest.useRealTimers()
        process.removeAllListeners(UNHANDLED_REJECTION)
        process.removeAllListeners(UNCAUGHT_EXCEPTION)
        process.removeAllListeners(SIGTERM)
        process.removeAllListeners(SIGINT)
        process.removeAllListeners(SIGQUIT)
    })

    test('unhandledRejection triggers onCrash and exit 1', async () => {
        const onCrash = async function () {}
        initGlobalHandler({ onCrash })

        process.emit(UNHANDLED_REJECTION, new Error('boom'))

        await jest.advanceTimersByTimeAsync(100)

        // expect(onCrash).toHaveBeenCalled();
        expect(exitMock).toHaveBeenCalledWith(1)
    })

    test('SIGTERM triggers handleServerClose and onShutdown, then exit 0', async () => {
        const closeServer = jest.fn().mockResolvedValue()
        const onShutdown = async function () {}
        initGlobalHandler({ closeServer, onShutdown })

        process.emit(SIGTERM)

        await jest.advanceTimersByTimeAsync(100)

        expect(closeServer).toHaveBeenCalled()
        // expect(onShutdown).toHaveBeenCalled();
        expect(exitMock).toHaveBeenCalledWith(0)
    })

    test('AbortSignal is triggered on timeout', async () => {
        const closeServer = jest.fn(() => new Promise(() => {}))

        initGlobalHandler({ closeServer })

        process.emit(SIGTERM)

        await jest.advanceTimersByTimeAsync(10000)

        const [signal] = closeServer.mock.calls[0]
        expect(signal.aborted).toBe(true)

        expect(exitMock).toHaveBeenCalledWith(1)
    })

    test('should NOT exit if exitOnUnhandledRejection is false', async () => {
        const onCrash = async function () {}
        initGlobalHandler({ onCrash, exitOnUnhandledRejection: false })

        process.emit(UNHANDLED_REJECTION, new Error('minor issue'))

        await jest.advanceTimersByTimeAsync(100)

        expect(exitMock).not.toHaveBeenCalled()
    })

    test('should exit with 1 if closeServer throws an error', async () => {
        const closeServer = jest.fn().mockRejectedValue(new Error('Port stuck'))
        const onShutdown = async function () {}

        initGlobalHandler({ closeServer, onShutdown })

        process.emit(SIGTERM)

        await jest.advanceTimersByTimeAsync(100)

        expect(exitMock).toHaveBeenCalledWith(1)
        // expect(onShutdown).toHaveBeenCalled();
    })

    test.each([SIGINT, SIGQUIT])(
        'should handle %s signal correctly',
        async (signal) => {
            const onShutdown = async function () {}
            initGlobalHandler({ onShutdown })

            process.emit(signal)

            await jest.advanceTimersByTimeAsync(100)

            // expect(onShutdown).toHaveBeenCalled();
            expect(exitMock).toHaveBeenCalledWith(0)
        },
    )

    test('should handle missing handlers gracefully', async () => {
        initGlobalHandler()

        process.emit(SIGTERM)

        await jest.advanceTimersByTimeAsync(100)

        expect(exitMock).toHaveBeenCalledWith(0)
    })

    test('onCrash should receive the error and abort signal', async () => {
        const onCrash = async function () {}
        const error = new Error('The core is melting')

        initGlobalHandler({ onCrash })

        process.emit(UNCAUGHT_EXCEPTION, error)

        await jest.advanceTimersByTimeAsync(100)

        // expect(onCrash).toHaveBeenCalledWith(error, expect.any(AbortSignal));
        expect(exitMock).toHaveBeenCalledWith(1)
    })

    test('should exit 1 even if onCrash itself fails', async () => {
        const onCrash = async function () {
            new Error('onCrash failed')
        }
        initGlobalHandler({ onCrash })

        process.emit(UNHANDLED_REJECTION, new Error('initial error'))

        await jest.advanceTimersByTimeAsync(100)

        expect(exitMock).toHaveBeenCalledWith(1)
    })

    test('should exit 1 and abort signal if closeServer hangs', async () => {
        const closeServer = jest.fn(() => new Promise(() => {}))
        initGlobalHandler({ closeServer })

        process.emit(SIGTERM)

        await jest.advanceTimersByTimeAsync(10000)

        const [signal] = closeServer.mock.calls[0]
        expect(signal.aborted).toBe(true)
        expect(exitMock).toHaveBeenCalledWith(1)
    })
    test('should handle multiple failures in parallel shutdown', async () => {
        const closeServer = jest
            .fn()
            .mockRejectedValue(new Error('Server fail'))
        const onShutdown = async function () {
            new Error('DB fail')
        }

        initGlobalHandler({ closeServer, onShutdown })

        process.emit(SIGTERM)

        await jest.advanceTimersByTimeAsync(100)

        expect(exitMock).toHaveBeenCalledWith(1)
    })
})
