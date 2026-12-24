QUnit.test(
    'AST DOMParser fallback never runs event handlers of untrusted markup ' +
    '(#22354)',
    function (assert) {
        const done = assert.async(),
            originalParseFromString = window.DOMParser.prototype
                .parseFromString;

        // Parse and render the markup while the first `failingCalls` calls
        // to DOMParser throw
        function render(flag, failingCalls) {
            let callCount = 0;

            window.DOMParser.prototype.parseFromString = function () {
                callCount++;
                if (callCount <= failingCalls) {
                    throw new Error('DOMParser failed');
                }
                return originalParseFromString.apply(this, arguments);
            };

            try {
                new Highcharts.AST(
                    '<img src="x" onerror="window.' + flag + ' = true">'
                ).addToDOM(document.createElement('div'));
            } finally {
                window.DOMParser.prototype.parseFromString =
                    originalParseFromString;
            }
        }

        // The first DOMParser attempt throws, like the Trusted Types
        // `createHTML` failure during a scripted print (#16931)
        render('astXssRetry', 1);

        // DOMParser is not usable at all
        render('astXssInert', Infinity);

        // Control: assigning the same markup to the innerHTML of an element
        // of the live document, which is what the fallback used to do, runs
        // the handler once the image fails to load
        document.createElement('div').innerHTML =
            '<img src="x" onerror="window.astXssControl = true">';

        const start = Date.now();

        (function check() {
            if (!window.astXssControl && Date.now() - start < 5000) {
                setTimeout(check, 50);
                return;
            }

            // Give the markup parsed by the AST the same time to load
            setTimeout(function () {
                assert.strictEqual(
                    window.astXssControl,
                    true,
                    'Control: the onerror handler runs for markup assigned ' +
                    'to a live element'
                );
                assert.strictEqual(
                    window.astXssRetry,
                    void 0,
                    'Retry fallback - the onerror handler should never run'
                );
                assert.strictEqual(
                    window.astXssInert,
                    void 0,
                    'Inert document fallback - the onerror handler should ' +
                    'never run'
                );

                delete window.astXssControl;
                delete window.astXssRetry;
                delete window.astXssInert;
                done();
            }, 250);
        }());
    }
);
