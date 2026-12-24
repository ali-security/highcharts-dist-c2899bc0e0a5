QUnit.test(
    'Nested keys should not allow prototype pollution',
    function (assert) {
        var chart = Highcharts.chart('container', {
                series: [
                    {
                        keys: [
                            '__proto__.polluted',
                            'constructor.prototype.alsoPolluted',
                            'y'
                        ],
                        data: [['yes', 'yes', 1]]
                    }
                ]
            }),
            point = chart.series[0].points[0];

        assert.strictEqual(
            {}.polluted,
            undefined,
            'Object.prototype should not be polluted through __proto__'
        );

        assert.strictEqual(
            {}.alsoPolluted,
            undefined,
            'Object.prototype should not be polluted through constructor'
        );

        assert.strictEqual(point.y, 1, 'Remaining keys should still apply');
    }
);

QUnit.test(
    'Data module column mapping should not allow prototype pollution',
    function (assert) {
        // Clear what an earlier failing test may have left, so that this test
        // only checks its own entry point
        delete Object.prototype.polluted;
        delete Object.prototype.alsoPolluted;

        var chart = Highcharts.chart('container', {
                data: {
                    csv: 'X,Y,A,B\n1,2,yes,yes\n2,3,yes,yes',
                    seriesMapping: [{
                        x: 0,
                        y: 1,
                        '__proto__.dataPolluted': 2,
                        'constructor.prototype.dataAlsoPolluted': 3
                    }]
                }
            }),
            points = chart.series[0].points;

        assert.strictEqual(
            {}.dataPolluted,
            undefined,
            'Object.prototype should not be polluted through a __proto__ ' +
            'column mapping'
        );

        assert.strictEqual(
            {}.dataAlsoPolluted,
            undefined,
            'Object.prototype should not be polluted through a constructor ' +
            'column mapping'
        );

        assert.deepEqual(
            points.map(function (point) {
                return point.y;
            }),
            [2, 3],
            'Remaining column mappings should still apply'
        );
    }
);

QUnit.test(
    'setNestedProperty should reject prototype keys at any depth',
    function (assert) {
        // Clear what an earlier failing test may have left, so that this test
        // only checks its own entry point
        delete Object.prototype.dataPolluted;
        delete Object.prototype.dataAlsoPolluted;

        var setNestedProperty = Highcharts.Point.prototype.setNestedProperty,
            target = {};

        setNestedProperty(target, 'yes', 'a.__proto__.deepPolluted');
        setNestedProperty(target, 'yes', 'b.constructor.prototype.deep2');

        assert.strictEqual(
            {}.deepPolluted,
            undefined,
            'Object.prototype should not be polluted by a nested __proto__ key'
        );
        assert.strictEqual(
            {}.deep2,
            undefined,
            'Object.prototype should not be polluted by a nested constructor key'
        );

        assert.strictEqual(
            setNestedProperty(target, 1, 'c.d.e'),
            target,
            'The target object should be returned'
        );
        assert.strictEqual(
            target.c.d.e,
            1,
            'Regular nested keys should still be set'
        );
    }
);
