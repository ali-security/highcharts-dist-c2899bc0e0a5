QUnit.module('Breadcrumbs XSS in sunburst', function () {

    QUnit.test(
        'Sunburst breadcrumbs style should not become event handlers',
        function (assert) {
            const chart = Highcharts.chart('container', {
                chart: {
                    animation: false
                },
                series: [{
                    type: 'sunburst',
                    animation: false,
                    allowTraversingTree: true,
                    breadcrumbs: {
                        showFullPath: true,
                        style: {
                            onmouseover: 'window.breadcrumbsPwned = true',
                            fontWeight: 'bold'
                        }
                    },
                    data: [{
                        id: 'root',
                        name: 'Root'
                    }, {
                        id: 'A',
                        name: 'A',
                        parent: 'root'
                    }, {
                        id: 'A1',
                        name: 'A1',
                        parent: 'A',
                        value: 1
                    }, {
                        id: 'A2',
                        name: 'A2',
                        parent: 'A',
                        value: 2
                    }, {
                        id: 'B',
                        name: 'B',
                        parent: 'root',
                        value: 3
                    }]
                }]
            });

            chart.series[0].setRootNode('A', true, { trigger: 'click' });

            const button = document.querySelector(
                '.highcharts-breadcrumbs-button'
            );

            assert.ok(
                button,
                'The breadcrumbs button should be rendered'
            );

            assert.strictEqual(
                button.getAttribute('onmouseover'),
                null,
                'The `onmouseover` key should not be set as an attribute'
            );

            assert.notOk(
                button.onmouseover,
                'The `onmouseover` key should not become a live event handler'
            );

            assert.strictEqual(
                window.getComputedStyle(
                    button.querySelector('text')
                ).fontWeight,
                '700',
                'CSS properties in the style option should be applied'
            );
        }
    );
});
