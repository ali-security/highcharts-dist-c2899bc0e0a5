QUnit.test(
    'AST DOMParser fallback never executes unsanitized markup (#22354)',
    assert => {
        const originalParseFromString = window.DOMParser.prototype
            .parseFromString;
        const maliciousMarkup =
            '<img src="x" onerror="window.astXssExecuted = true">';

        function assertMarkupIsSafe(container, message) {
            const img = container.querySelector('img');

            assert.notOk(
                img && img.getAttribute('onerror'),
                `${message} - onerror attribute should be stripped.`
            );
            assert.strictEqual(
                window.astXssExecuted,
                false,
                `${message} - markup should never execute.`
            );
        }

        // Case 1: the first DOMParser attempt throws, simulating the
        // Trusted Types `createHTML` failure during a scripted print
        // (#16931). The AST should retry with the raw markup string
        // instead of giving up.
        let callCount = 0;
        window.DOMParser.prototype.parseFromString = function (...args) {
            callCount++;
            if (callCount === 1) {
                throw new Error(
                    'The provided callback is no longer runnable'
                );
            }
            return originalParseFromString.apply(this, args);
        };

        window.astXssExecuted = false;
        const retryContainer = document.createElement('div');

        try {
            new Highcharts.AST(maliciousMarkup).addToDOM(retryContainer);
        } finally {
            window.DOMParser.prototype.parseFromString =
                originalParseFromString;
        }

        assert.ok(
            callCount > 1,
            'DOMParser should be retried with the raw markup string after ' +
            'the first parse attempt fails.'
        );
        assertMarkupIsSafe(retryContainer, 'Retry fallback');

        // Case 2: DOMParser is entirely unusable. The AST must parse into
        // a detached, inert document rather than assigning the markup to
        // a live element's innerHTML.
        window.DOMParser.prototype.parseFromString = function () {
            throw new Error('DOMParser unavailable');
        };

        window.astXssExecuted = false;
        const inertContainer = document.createElement('div');

        try {
            new Highcharts.AST(maliciousMarkup).addToDOM(inertContainer);
        } finally {
            window.DOMParser.prototype.parseFromString =
                originalParseFromString;
        }

        assertMarkupIsSafe(inertContainer, 'Inert document fallback');

        delete window.astXssExecuted;
    }
);
