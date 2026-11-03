import { readFileSync } from 'fs';
import { resolve } from 'path';
import { defineConfig } from 'vite';

const { version } = JSON.parse(readFileSync(resolve('./package.json')).toString());

export default defineConfig(({ mode }) => {
    const production = mode === 'production';

    const fileNames: Record<string, string> = production
        ? { es: 'runtime.min.js', umd: 'runtime.umd.js' }
        : { es: 'runtime.js', umd: 'runtime.umd.dev.js' };

    return {
        define: {
            APP_ENV: JSON.stringify(mode),
            APP_VERSION: JSON.stringify(version),
        },
        build: {
            // production and development builds write side by side into dist/
            emptyOutDir: false,
            minify: production,
            sourcemap: false,
            lib: {
                entry: resolve('./src/runtime.ts'),
                name: 'JsFusion',
                formats: ['es', 'umd'],
                fileName: (format) => fileNames[format],
            },
        },
        test: {
            environment: 'jsdom',
            globals: true,
            include: ['__tests__/**/*.test.js'],
        },
    };
});
