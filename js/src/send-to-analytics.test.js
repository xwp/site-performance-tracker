import { sendToAnalytics } from './send-to-analytics';

const metric = {
	name: 'LCP',
	value: 1234.5,
	delta: 1234.5,
	id: 'v4-123',
	rating: 'good',
	attribution: { element: 'h1' },
};

describe( 'sendToAnalytics', () => {
	beforeEach( () => {
		window.webVitalsAnalyticsData = [ { ga4_id: 'G-TEST1234' } ];
	} );

	afterEach( () => {
		delete window.webVitalsAnalyticsData;
		delete window.gtag;
		delete window.dataLayer;
	} );

	test( 'configures the GA4 ID and routes the event to it when gtag is missing', () => {
		window.dataLayer = [];

		sendToAnalytics( metric );

		// gtag pushes `arguments` objects, so convert them to arrays to compare.
		const pushes = window.dataLayer.map( ( args ) => Array.from( args ) );

		expect( pushes ).toEqual( [
			[ 'config', 'G-TEST1234', { send_page_view: false } ],
			[ 'event', 'LCP', expect.objectContaining( { send_to: 'G-TEST1234', metric_id: 'v4-123' } ) ],
		] );
	} );

	test( 'routes the event to the GA4 ID without calling config when gtag exists', () => {
		window.gtag = jest.fn();
		window.dataLayer = [];

		sendToAnalytics( metric );

		expect( window.gtag ).toHaveBeenCalledTimes( 1 );
		expect( window.gtag ).toHaveBeenCalledWith(
			'event',
			'LCP',
			expect.objectContaining( { send_to: 'G-TEST1234', metric_id: 'v4-123' } )
		);
		expect( window.dataLayer ).toHaveLength( 0 );
	} );

	test.each( [ 'GTM-TEST123', 'UA-12345-1' ] )( 'keeps the default routing for a non-GA4 ID (%s)', ( id ) => {
		window.webVitalsAnalyticsData = [ { ga4_id: id } ];
		window.gtag = jest.fn();

		sendToAnalytics( metric );

		expect( window.gtag ).toHaveBeenCalledTimes( 1 );
		expect( window.gtag ).toHaveBeenCalledWith( 'event', 'LCP', expect.not.objectContaining( { send_to: id } ) );
	} );

	test.each( [
		[ 'existing gtag', true ],
		[ 'only a dataLayer', false ],
	] )( 'sends nothing without a GA4 ID (%s)', ( label, hasGtag ) => {
		const gtag = jest.fn();
		window.webVitalsAnalyticsData = [ {} ];
		window.dataLayer = [];
		if ( hasGtag ) {
			window.gtag = gtag;
		}

		sendToAnalytics( metric );

		expect( gtag ).not.toHaveBeenCalled();
		expect( window.dataLayer ).toHaveLength( 0 );
	} );
} );
