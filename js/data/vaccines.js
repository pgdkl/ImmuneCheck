/**
 * Vaccine catalog for the ImmuneCheck prototype.
 * Validity periods are simplified for demonstration purposes and are not medical advice.
 */

export const VACCINES = [
    {
        id: 'tetanus',
        name: 'Tetanus',
        aliases: ['Tdap', 'Td', 'Lockjaw'],
        category: 'routine',
        validityMonths: 120,
        description: 'Protects against tetanus (lockjaw), diphtheria and pertussis depending on the formulation.',
        notes: 'A booster is recommended every 10 years for adults; simplified validity for this demo.'
    },
    {
        id: 'polio',
        name: 'Polio',
        aliases: ['IPV', 'OPV'],
        category: 'routine',
        validityMonths: null,
        description: 'Inactivated polio vaccine given as a childhood series to prevent poliomyelitis.',
        notes: 'Primary series is usually completed in childhood and is treated as lifelong in this demo.'
    },
    {
        id: 'mmr',
        name: 'Measles, Mumps, Rubella',
        aliases: ['MMR', 'Measles'],
        category: 'routine',
        validityMonths: null,
        description: 'Combined live vaccine against measles, mumps and rubella.',
        notes: 'Two doses are typically given in childhood; protection is treated as lifelong in this demo.'
    },
    {
        id: 'varicella',
        name: 'Varicella',
        aliases: ['Chickenpox', 'Varicella zoster'],
        category: 'routine',
        validityMonths: null,
        description: 'Protects against chickenpox, which is usually milder in childhood but can be severe in adults.',
        notes: 'Two doses are commonly given; documented infection or vaccination is treated as lifelong in this demo.'
    },
    {
        id: 'hepatitisA',
        name: 'Hepatitis A',
        aliases: ['Hep A', 'HAV'],
        category: 'routine',
        validityMonths: 240,
        description: 'Protects against hepatitis A, a liver infection often spread through contaminated food and water.',
        notes: 'Given as a two-dose series; protection is simplified to 20 years for this demo.'
    },
    {
        id: 'hepatitisB',
        name: 'Hepatitis B',
        aliases: ['Hep B', 'HBV'],
        category: 'routine',
        validityMonths: null,
        description: 'Protects against hepatitis B, a liver infection spread through blood and bodily fluids.',
        notes: 'Usually a three-dose series in infancy or adolescence; treated as lifelong in this demo.'
    }
];

export function getVaccine(id) {
    return VACCINES.find((vaccine) => vaccine.id === id);
}
