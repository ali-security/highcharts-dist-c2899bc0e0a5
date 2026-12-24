// Minify X.src.js into X.js the way upstream highcharts/highcharts v13.0.0
// does (tools/gulptasks/scripts-compile.js): @swc/core minify with the same
// options, then the same '@license ' and '.src.js' replacements.
// Usage: node minify.cjs <dir containing node_modules/@swc/core> < file-list
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const swc = require(path.join(process.argv[2], '@swc/core'));

const files = fs.readFileSync(0, 'utf-8').split('\n').filter(Boolean);

(async () => {
    for (const input of files) {
        const output = input.replace('.src.js', '.js');
        if (!fs.existsSync(output)) {
            throw new Error(`${output} not found next to ${input}`);
        }
        const isModule = ('/' + input).includes('/esm/');
        const result = await swc.minify(fs.readFileSync(input, 'utf-8'), {
            compress: {},
            format: { comments: 'some' },
            mangle: true,
            module: isModule,
            sourceMap: true
        });
        fs.writeFileSync(
            output,
            result.code
                .replace('@license ', '')
                .replace(/\.src\.js\b/gsu, '.js')
        );
        execFileSync(
            process.execPath,
            isModule ? ['--input-type=module', '--check'] : ['--check', output],
            { input: isModule ? fs.readFileSync(output) : undefined, stdio: ['pipe', 'inherit', 'inherit'] }
        );
        console.log(`${input} => ${output} (${fs.statSync(output).size} bytes)`);
    }
    console.log(`Regenerated ${files.length} minified file(s)`);
})().catch(error => {
    console.error(error);
    process.exit(1);
});
