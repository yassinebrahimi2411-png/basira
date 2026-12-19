// AUTO-GENERATED from catalog/catalog.json by scripts/gen-catalog.mjs. Do not edit.
import type { CatalogData } from './types.js';

export const CATALOG_DATA: CatalogData = {
  "schemaVersion": 1,
  "currency": {
    "code": "DZD",
    "symbol": {
      "ar": "د.ج",
      "fr": "DA",
      "en": "DA",
      "kab": "DA"
    },
    "unit": {
      "ar": "دينار جزائري",
      "fr": "dinars algériens",
      "en": "Algerian dinars",
      "kab": "idinaren n Lezzayer"
    },
    "totalWord": {
      "ar": "المجموع",
      "fr": "Total",
      "en": "Total",
      "kab": "Meṛṛa"
    }
  },
  "languages": {
    "ar": {
      "name": "العربية",
      "dir": "rtl",
      "status": "draft"
    },
    "fr": {
      "name": "Français",
      "dir": "ltr",
      "status": "ok"
    },
    "en": {
      "name": "English",
      "dir": "ltr",
      "status": "ok"
    },
    "kab": {
      "name": "Taqbaylit (ⵜⴰⵇⴱⴰⵢⵍⵉⵜ)",
      "dir": "ltr",
      "status": "draft-needs-native-review",
      "note": "Numerals follow the Kabyle forms listed on languagesandnumbers.com (yiwen, sin, xemsa, ɛecṛa, ɛecrin, xemsin, mya, mitin, xems-mya, alef, juǧ alaf). The words for dinar/coin/banknote and the grammatical linking (n, annexed state) are NOT verified: have a native speaker review them, then correct with overrideNames()."
    }
  },
  "denominations": [
    {
      "id": "coin_1",
      "kind": "coin",
      "value": 1,
      "bimetallic": false,
      "circulation": "rare",
      "names": {
        "ar": {
          "short": "دينار واحد",
          "full": "قطعة نقدية من دينار واحد"
        },
        "fr": {
          "short": "1 dinar",
          "full": "pièce de 1 dinar"
        },
        "en": {
          "short": "1 dinar",
          "full": "1-dinar coin"
        },
        "kab": {
          "short": "yiwen n wedinar",
          "full": "tadrimt n yiwen n wedinar"
        }
      },
      "variants": [
        "1992 series"
      ]
    },
    {
      "id": "coin_2",
      "kind": "coin",
      "value": 2,
      "bimetallic": false,
      "circulation": "rare",
      "names": {
        "ar": {
          "short": "ديناران",
          "full": "قطعة نقدية من دينارين"
        },
        "fr": {
          "short": "2 dinars",
          "full": "pièce de 2 dinars"
        },
        "en": {
          "short": "2 dinars",
          "full": "2-dinar coin"
        },
        "kab": {
          "short": "sin idinaren",
          "full": "tadrimt n sin idinaren"
        }
      },
      "variants": [
        "1992 series"
      ]
    },
    {
      "id": "coin_5",
      "kind": "coin",
      "value": 5,
      "bimetallic": false,
      "circulation": "common",
      "names": {
        "ar": {
          "short": "خمسة دنانير",
          "full": "قطعة نقدية من خمسة دنانير"
        },
        "fr": {
          "short": "5 dinars",
          "full": "pièce de 5 dinars"
        },
        "en": {
          "short": "5 dinars",
          "full": "5-dinar coin"
        },
        "kab": {
          "short": "xemsa idinaren",
          "full": "tadrimt n xemsa idinaren"
        }
      },
      "variants": [
        "1992 series"
      ]
    },
    {
      "id": "coin_10",
      "kind": "coin",
      "value": 10,
      "bimetallic": true,
      "circulation": "common",
      "names": {
        "ar": {
          "short": "عشرة دنانير",
          "full": "قطعة نقدية من عشرة دنانير"
        },
        "fr": {
          "short": "10 dinars",
          "full": "pièce de 10 dinars"
        },
        "en": {
          "short": "10 dinars",
          "full": "10-dinar coin"
        },
        "kab": {
          "short": "ɛecṛa idinaren",
          "full": "tadrimt n ɛecṛa idinaren"
        }
      },
      "variants": [
        "1992 series",
        "2023 design (renewable energy theme)"
      ]
    },
    {
      "id": "coin_20",
      "kind": "coin",
      "value": 20,
      "bimetallic": true,
      "circulation": "common",
      "names": {
        "ar": {
          "short": "عشرون ديناراً",
          "full": "قطعة نقدية من عشرين ديناراً"
        },
        "fr": {
          "short": "20 dinars",
          "full": "pièce de 20 dinars"
        },
        "en": {
          "short": "20 dinars",
          "full": "20-dinar coin"
        },
        "kab": {
          "short": "ɛecrin n wedinar",
          "full": "tadrimt n ɛecrin n wedinar"
        }
      },
      "variants": [
        "1992 series"
      ]
    },
    {
      "id": "coin_50",
      "kind": "coin",
      "value": 50,
      "bimetallic": true,
      "circulation": "common",
      "names": {
        "ar": {
          "short": "خمسون ديناراً",
          "full": "قطعة نقدية من خمسين ديناراً"
        },
        "fr": {
          "short": "50 dinars",
          "full": "pièce de 50 dinars"
        },
        "en": {
          "short": "50 dinars",
          "full": "50-dinar coin"
        },
        "kab": {
          "short": "xemsin n wedinar",
          "full": "tadrimt n xemsin n wedinar"
        }
      },
      "variants": [
        "1992 series",
        "new series (2021)"
      ]
    },
    {
      "id": "coin_100",
      "kind": "coin",
      "value": 100,
      "bimetallic": true,
      "circulation": "common",
      "names": {
        "ar": {
          "short": "مئة دينار",
          "full": "قطعة نقدية من مئة دينار"
        },
        "fr": {
          "short": "100 dinars",
          "full": "pièce de 100 dinars"
        },
        "en": {
          "short": "100 dinars",
          "full": "100-dinar coin"
        },
        "kab": {
          "short": "mya n wedinar",
          "full": "tadrimt n mya n wedinar"
        }
      },
      "variants": [
        "1992 series",
        "new series (2021)"
      ]
    },
    {
      "id": "coin_200",
      "kind": "coin",
      "value": 200,
      "bimetallic": true,
      "circulation": "common",
      "names": {
        "ar": {
          "short": "مئتا دينار",
          "full": "قطعة نقدية من مئتي دينار"
        },
        "fr": {
          "short": "200 dinars",
          "full": "pièce de 200 dinars"
        },
        "en": {
          "short": "200 dinars",
          "full": "200-dinar coin"
        },
        "kab": {
          "short": "mitin n wedinar",
          "full": "tadrimt n mitin n wedinar"
        }
      },
      "variants": [
        "2012 commemorative (50th independence)",
        "2020/2021 series",
        "2022 commemorative (60th independence)"
      ]
    },
    {
      "id": "note_100",
      "kind": "banknote",
      "value": 100,
      "bimetallic": false,
      "circulation": "rare",
      "names": {
        "ar": {
          "short": "مئة دينار",
          "full": "ورقة نقدية من مئة دينار"
        },
        "fr": {
          "short": "100 dinars",
          "full": "billet de 100 dinars"
        },
        "en": {
          "short": "100 dinars",
          "full": "100-dinar banknote"
        },
        "kab": {
          "short": "mya n wedinar",
          "full": "tawriqt n mya n wedinar"
        }
      },
      "variants": [
        "1992 series"
      ]
    },
    {
      "id": "note_200",
      "kind": "banknote",
      "value": 200,
      "bimetallic": false,
      "circulation": "common",
      "names": {
        "ar": {
          "short": "مئتا دينار",
          "full": "ورقة نقدية من مئتي دينار"
        },
        "fr": {
          "short": "200 dinars",
          "full": "billet de 200 dinars"
        },
        "en": {
          "short": "200 dinars",
          "full": "200-dinar banknote"
        },
        "kab": {
          "short": "mitin n wedinar",
          "full": "tawriqt n mitin n wedinar"
        }
      },
      "variants": [
        "1992 series"
      ]
    },
    {
      "id": "note_500",
      "kind": "banknote",
      "value": 500,
      "bimetallic": false,
      "circulation": "common",
      "names": {
        "ar": {
          "short": "خمسمئة دينار",
          "full": "ورقة نقدية من خمسمئة دينار"
        },
        "fr": {
          "short": "500 dinars",
          "full": "billet de 500 dinars"
        },
        "en": {
          "short": "500 dinars",
          "full": "500-dinar banknote"
        },
        "kab": {
          "short": "xems-mya n wedinar",
          "full": "tawriqt n xems-mya n wedinar"
        }
      },
      "variants": [
        "1992 series",
        "2018 series (issued 2019)"
      ]
    },
    {
      "id": "note_1000",
      "kind": "banknote",
      "value": 1000,
      "bimetallic": false,
      "circulation": "common",
      "names": {
        "ar": {
          "short": "ألف دينار",
          "full": "ورقة نقدية من ألف دينار"
        },
        "fr": {
          "short": "1000 dinars",
          "full": "billet de 1000 dinars"
        },
        "en": {
          "short": "1000 dinars",
          "full": "1000-dinar banknote"
        },
        "kab": {
          "short": "alef n wedinar",
          "full": "tawriqt n alef n wedinar"
        }
      },
      "variants": [
        "1992 series",
        "2018 series (issued 2019)"
      ]
    },
    {
      "id": "note_2000",
      "kind": "banknote",
      "value": 2000,
      "bimetallic": false,
      "circulation": "common",
      "names": {
        "ar": {
          "short": "ألفا دينار",
          "full": "ورقة نقدية من ألفي دينار"
        },
        "fr": {
          "short": "2000 dinars",
          "full": "billet de 2000 dinars"
        },
        "en": {
          "short": "2000 dinars",
          "full": "2000-dinar banknote"
        },
        "kab": {
          "short": "juǧ alaf n wedinar",
          "full": "tawriqt n juǧ alaf n wedinar"
        }
      },
      "variants": [
        "2020 'Heroes of the Revolution' (issued 2021)",
        "2022 commemorative (Arab League summit / 60th independence)"
      ]
    }
  ]
};
