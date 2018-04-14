/**
 * Travel destination catalog for the ImmuneCheck prototype.
 * Entry requirements and recommendations are simplified for demonstration purposes
 * and are not medical advice. Travellers should confirm requirements with an official
 * source or a travel health clinic before booking.
 */

export const DESTINATIONS = [
    {
        id: 'brazil',
        name: 'Brazil',
        region: 'South America',
        required: ['yellowFever'],
        recommended: ['hepatitisA', 'typhoid'],
        notes: 'Yellow fever vaccination is required for entry to some areas; hepatitis A and typhoid are recommended for most travellers.'
    },
    {
        id: 'peru',
        name: 'Peru',
        region: 'South America',
        required: ['yellowFever'],
        recommended: ['hepatitisA', 'typhoid', 'rabies'],
        notes: 'Yellow fever vaccination is required for travel to the Amazon basin; take care with food, water and animal contact.'
    },
    {
        id: 'colombia',
        name: 'Colombia',
        region: 'South America',
        required: ['yellowFever'],
        recommended: ['hepatitisA', 'typhoid'],
        notes: 'Yellow fever vaccination is required for entry to some national parks and jungle regions; hepatitis A and typhoid are recommended.'
    },
    {
        id: 'kenya',
        name: 'Kenya',
        region: 'Africa',
        required: ['yellowFever'],
        recommended: ['hepatitisA', 'typhoid', 'rabies'],
        notes: 'Yellow fever vaccination is required for entry; hepatitis A, typhoid and rabies protection are recommended for safari and rural travel.'
    },
    {
        id: 'nigeria',
        name: 'Nigeria',
        region: 'Africa',
        required: ['yellowFever'],
        recommended: ['hepatitisA', 'typhoid', 'meningococcal'],
        notes: 'Yellow fever vaccination is required for entry; hepatitis A, typhoid and meningococcal vaccines are recommended, and a polio booster may be advised for longer stays.'
    },
    {
        id: 'southAfrica',
        name: 'South Africa',
        region: 'Africa',
        required: [],
        recommended: ['hepatitisA', 'typhoid', 'rabies'],
        notes: 'No vaccinations are required for entry; hepatitis A and typhoid are recommended, and rabies pre-exposure vaccination is worth considering for wildlife or rural work.'
    },
    {
        id: 'egypt',
        name: 'Egypt',
        region: 'Africa',
        required: [],
        recommended: ['hepatitisA', 'typhoid'],
        notes: 'No vaccinations are required for entry; hepatitis A and typhoid vaccines are recommended for most travellers, especially outside major resorts.'
    },
    {
        id: 'india',
        name: 'India',
        region: 'Asia',
        required: [],
        recommended: ['hepatitisA', 'typhoid', 'japaneseEncephalitis', 'rabies'],
        notes: 'No vaccinations are required for entry; hepatitis A, typhoid, Japanese encephalitis and rabies protection are recommended for many itineraries.'
    },
    {
        id: 'thailand',
        name: 'Thailand',
        region: 'Asia',
        required: [],
        recommended: ['hepatitisA', 'typhoid', 'japaneseEncephalitis', 'rabies'],
        notes: 'No vaccinations are required for entry; hepatitis A, typhoid and rabies protection are recommended, with Japanese encephalitis vaccine for rural or longer stays.'
    },
    {
        id: 'vietnam',
        name: 'Vietnam',
        region: 'Asia',
        required: [],
        recommended: ['hepatitisA', 'typhoid', 'japaneseEncephalitis'],
        notes: 'No vaccinations are required for entry; hepatitis A, typhoid and Japanese encephalitis vaccines are recommended for most travellers.'
    },
    {
        id: 'indonesia',
        name: 'Indonesia',
        region: 'Asia',
        required: ['yellowFever'],
        recommended: ['hepatitisA', 'typhoid', 'japaneseEncephalitis', 'rabies'],
        notes: 'Yellow fever vaccination is required for travellers arriving from countries with a yellow fever risk; hepatitis A, typhoid, Japanese encephalitis and rabies protection are recommended.'
    },
    {
        id: 'philippines',
        name: 'Philippines',
        region: 'Asia',
        required: [],
        recommended: ['hepatitisA', 'typhoid', 'rabies'],
        notes: 'No vaccinations are required for entry; hepatitis A and typhoid vaccines are recommended, along with rabies pre-exposure vaccination for rural travel or animal work.'
    }
];

export function getDestination(id) {
    return DESTINATIONS.find((destination) => destination.id === id);
}
