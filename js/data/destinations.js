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
    }
];

export function getDestination(id) {
    return DESTINATIONS.find((destination) => destination.id === id);
}
