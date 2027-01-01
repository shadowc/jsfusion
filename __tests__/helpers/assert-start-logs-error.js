/**
 * @param {Runtime} JsFusion
 */
export const assertStartLogsError = (JsFusion) => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    JsFusion.start();

    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
};
