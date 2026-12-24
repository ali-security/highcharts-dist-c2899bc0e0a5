/* eslint-disable no-script-url */
QUnit.test('Script injection through AST options', assert => {
    const chart = Highcharts.chart('container', {
        chart: {
            styledMode: true
        },

        title: {
            text: '<a xlink:href="javascript:document.body.innerText=' +
                '\'Compromised :/\'">Click me</a>'
        },

        defs: {
            xss: {
                tagName: 'script',
                href: '',
                onerror: 'javascript:document.body.innerText=' +
                    '"Compromised :/"'
            }
        }
    });

    assert.strictEqual(
        chart.container.querySelector('script'),
        null,
        'No script tag should be allowed in the definitions'
    );

    const svg = chart.exporting.getSVG();
    assert.strictEqual(
        svg.indexOf('xlink:href="javascript:'),
        -1,
        'Links with javascript: should not be allowed in the exported SVG'
    );
});

QUnit.test('xlink:href should be run through the reference allow list', assert => {
    const errors = [],
        unbindError = Highcharts.addEvent(
            Highcharts,
            'displayError',
            function (e) {
                errors.push(e.code);
                // Keep the console clean
                e.preventDefault();
            }
        );

    const filtered = Highcharts.AST.filterUserAttributes({
        'xlink:href': 'javascript:window.xlinkXss = true;'
    });

    assert.strictEqual(
        filtered['xlink:href'],
        void 0,
        'A javascript: xlink:href should be removed by filterUserAttributes'
    );
    assert.ok(
        errors.indexOf(33) !== -1,
        'A warning should be reported for a disallowed xlink:href'
    );

    errors.length = 0;

    assert.strictEqual(
        Highcharts.AST.filterUserAttributes({
            'xlink:href': 'data:text/html,<script>alert(1)</script>'
        })['xlink:href'],
        void 0,
        'A data: xlink:href should be removed by filterUserAttributes'
    );

    errors.length = 0;

    assert.strictEqual(
        Highcharts.AST.filterUserAttributes({
            'xlink:href': 'https://www.highcharts.com/'
        })['xlink:href'],
        'https://www.highcharts.com/',
        'An allowed xlink:href should pass through the filter'
    );
    assert.strictEqual(
        errors.indexOf(33),
        -1,
        'No warning should be reported for an allowed xlink:href'
    );

    unbindError();
});

QUnit.test('xlink:href in text markup should be filtered in the DOM', assert => {
    const unbindError = Highcharts.addEvent(
        Highcharts,
        'displayError',
        function (e) {
            // Keep the console clean
            e.preventDefault();
        }
    );

    const chart = Highcharts.chart('container', {
        title: {
            text: '<a xlink:href="javascript:window.xlinkXss = true;">' +
                'Click me</a>'
        },
        subtitle: {
            text: '<a xlink:href="https://www.highcharts.com/">Safe link</a>'
        },
        series: [{
            data: [1, 2, 3]
        }]
    });

    const hasJavaScriptReference = [].some.call(
        chart.container.querySelectorAll('*'),
        el => [].some.call(
            el.attributes,
            attrib => /^\s*javascript:/i.test(attrib.value)
        )
    );

    assert.strictEqual(
        hasJavaScriptReference,
        false,
        'No rendered element should carry a javascript: reference'
    );

    const titleLink = chart.title.element.querySelector('a');
    assert.ok(
        !titleLink || !titleLink.getAttribute('xlink:href'),
        'The javascript: xlink:href should be stripped from the title link'
    );

    const subtitleLink = chart.subtitle.element.querySelector('a');
    assert.strictEqual(
        subtitleLink && subtitleLink.getAttribute('xlink:href'),
        'https://www.highcharts.com/',
        'An allowed xlink:href should be kept on the subtitle link'
    );

    assert.strictEqual(
        chart.exporting.getSVG().indexOf('xlink:href="javascript:'),
        -1,
        'Links with javascript: should not be allowed in the exported SVG'
    );

    unbindError();
    delete window.xlinkXss;
});
