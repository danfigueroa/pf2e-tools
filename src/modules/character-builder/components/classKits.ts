/* i18n-ignore-file */
// Composição básica e preço publicado em ClassKits.aspx?ID=17…32 (Player Core p. 268 e Player Core 2).
// Munição usa o lote de dez do preço da AON. O pacote do aventureiro já é um item de compra.
export interface ClassKit { id: string; price: number; items: [string, number][] }

export const CLASS_KITS: ClassKit[] = [
    // Bard Kit
    { id: "class-kit:class-kit-17", price: 7.52, items: [["item:armor-42",1],["item:weapon-358",1],["item:weapon-391",1],["item:weapon-430",1],["item:weapon-442",2],["item:equipment-2737-2503",1],["item:equipment-2700",1]] },
    // Cleric Kit
    { id: "class-kit:class-kit-18", price: 1.7, items: [["item:armor-39",1],["item:equipment-2745-2507",1],["item:equipment-2700",1]] },
    // Druid Kit
    { id: "class-kit:class-kit-19", price: 4, items: [["item:armor-44",1],["item:weapon-429",4],["item:weapon-365",1],["item:equipment-2743",1],["item:equipment-2700",1]] },
    // Fighter Kit
    { id: "class-kit:class-kit-20", price: 5.8, items: [["item:armor-45",1],["item:weapon-358",1],["item:equipment-2725",1],["item:equipment-2700",1]] },
    // Ranger Kit
    { id: "class-kit:class-kit-21", price: 3.7, items: [["item:armor-41",1],["item:weapon-358",1],["item:equipment-2700",1]] },
    // Rogue Kit
    { id: "class-kit:class-kit-22", price: 6.2, items: [["item:armor-41",1],["item:weapon-358",1],["item:weapon-391",1],["item:equipment-2700",1]] },
    // Witch Kit
    { id: "class-kit:class-kit-23", price: 1.82, items: [["item:armor-39",1],["item:weapon-364",1],["item:weapon-430",1],["item:weapon-442",2],["item:weapon-367",1],["item:equipment-2700",1]] },
    // Wizard Kit
    { id: "class-kit:class-kit-24", price: 2.6, items: [["item:armor-39",1],["item:weapon-367",1],["item:equipment-2762-2522",1],["item:equipment-2700",1]] },
    // Alchemist Kit
    { id: "class-kit:class-kit-25", price: 8.32, items: [["item:armor-42",1],["item:weapon-358",1],["item:weapon-430",1],["item:weapon-442",2],["item:equipment-2702",1],["item:equipment-2708",2],["item:equipment-2700",1]] },
    // Barbarian Kit
    { id: "class-kit:class-kit-26", price: 4, items: [["item:armor-44",1],["item:weapon-429",4],["item:equipment-2725",1],["item:equipment-2700",1]] },
    // Champion Kit
    { id: "class-kit:class-kit-27", price: 8.7, items: [["item:armor-46",1],["item:weapon-358",1],["item:weapon-429",4],["item:equipment-2718-2481",1],["item:equipment-2725",1],["item:equipment-2700",1]] },
    // Investigator Kit
    { id: "class-kit:class-kit-28", price: 9.2, items: [["item:armor-42",1],["item:weapon-425",1],["item:weapon-441",2],["item:weapon-392",1],["item:weapon-398",1],["item:equipment-2718-2481",1],["item:equipment-2700",1]] },
    // Monk Kit
    { id: "class-kit:class-kit-29", price: 5.3, items: [["item:armor-39",1],["item:weapon-426",10],["item:equipment-2713-2472",1],["item:equipment-2725",1],["item:equipment-3360-3244",1],["item:equipment-2700",1]] },
    // Oracle Kit
    { id: "class-kit:class-kit-30", price: 5.52, items: [["item:armor-42",1],["item:weapon-362",1],["item:weapon-430",1],["item:weapon-442",2],["item:equipment-2700",1]] },
    // Sorcerer Kit
    { id: "class-kit:class-kit-31", price: 2.42, items: [["item:armor-39",1],["item:weapon-358",1],["item:weapon-430",1],["item:weapon-442",2],["item:equipment-2700",1]] },
    // Swashbuckler Kit
    { id: "class-kit:class-kit-32", price: 8.7, items: [["item:armor-41",1],["item:weapon-427",1],["item:weapon-441",2],["item:weapon-391",1],["item:equipment-2700",1]] },
]
