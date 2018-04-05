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
    }
];

export function getDestination(id) {
    return DESTINATIONS.find((destination) => destination.id === id);
}
