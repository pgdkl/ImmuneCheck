/**
 * Demo outbreak feed for the ImmuneCheck prototype.
 * Cases, dates and statuses are illustrative sample data rather than live surveillance.
 */

export const OUTBREAKS = [
    {
        id: 'brazil-yellow-fever',
        disease: 'Yellow Fever',
        vaccineId: 'yellowFever',
        country: 'Brazil',
        countryCode: 'BR',
        region: 'South America',
        lat: -14.2,
        lon: -51.9,
        cases: 1240,
        riskLevel: 'high',
        status: 'active',
        reportedAt: '2018-07-18',
        updatedAt: '2018-08-02',
        summary: 'Yellow fever transmission has been confirmed in several south-eastern states, with unvaccinated travellers and outdoor workers at highest risk.',
        source: 'Demo surveillance feed'
    },
    {
        id: 'peru-yellow-fever',
        disease: 'Yellow Fever',
        vaccineId: 'yellowFever',
        country: 'Peru',
        countryCode: 'PE',
        region: 'South America',
        lat: -9.19,
        lon: -75.02,
        cases: 86,
        riskLevel: 'medium',
        status: 'monitoring',
        reportedAt: '2019-01-22',
        updatedAt: '2019-02-08',
        summary: 'Health authorities are monitoring yellow fever cases in rainforest provinces; vaccination is advised for travel to the Amazon basin.',
        source: 'Demo surveillance feed'
    },
    {
        id: 'kenya-cholera',
        disease: 'Cholera',
        vaccineId: 'cholera',
        country: 'Kenya',
        countryCode: 'KE',
        region: 'Africa',
        lat: -0.02,
        lon: 37.91,
        cases: 312,
        riskLevel: 'high',
        status: 'active',
        reportedAt: '2018-05-14',
        updatedAt: '2018-06-01',
        summary: 'A cholera outbreak linked to contaminated water has been reported in several counties; oral cholera vaccine is being offered to aid workers and local residents.',
        source: 'Demo surveillance feed'
    },
    {
        id: 'nigeria-measles',
        disease: 'Measles',
        vaccineId: 'mmr',
        country: 'Nigeria',
        countryCode: 'NG',
        region: 'Africa',
        lat: 9.08,
        lon: 8.68,
        cases: 890,
        riskLevel: 'high',
        status: 'active',
        reportedAt: '2018-03-02',
        updatedAt: '2018-04-10',
        summary: 'Measles cases are rising among under-vaccinated children in northern states; health teams are running supplementary immunisation campaigns.',
        source: 'Demo surveillance feed'
    }
];
