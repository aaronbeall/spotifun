/**
 * Hardcoded homepage artwork for Sam's static example profile.
 *
 * The homepage does not run live Cover Art Archive or Wikimedia lookups.
 * These URLs were looked up once and baked in so the mock homepage can show
 * real photos and covers. /example and the signed-in dashboard still fill
 * artwork on the client.
 */

export interface HomepageArtwork {
  url: string;
  credit: string;
  source: string;
}

export const HOMEPAGE_ARTIST_ART: Record<string, HomepageArtwork> = {
  "Japanese Breakfast": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Japanese_Breakfast_at_Day_In_Day_Out_Festival_02.jpg/500px-Japanese_Breakfast_at_Day_In_Day_Out_Festival_02.jpg",
    credit: "David Lee / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Mitski": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5b/MitskiUnionChap111023_%2813_of_30%29_%2853252051563%29_%28cropped%29.jpg/500px-MitskiUnionChap111023_%2813_of_30%29_%2853252051563%29_%28cropped%29.jpg",
    credit: "Raph_PH / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Beach House": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/72/Beach_House_at_House_of_Blues_San_Diego_on_July_1_2012.jpg/500px-Beach_House_at_House_of_Blues_San_Diego_on_July_1_2012.jpg",
    credit: "Tristan Loper / Wikimedia Commons (CC BY-SA 2.0)",
    source: "Wikimedia Commons",
  },
  "The Midnight": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/93/MidnightBrixton070522_%2828_of_30%29_%2852061108333%29.jpg/500px-MidnightBrixton070522_%2828_of_30%29_%2852061108333%29.jpg",
    credit: "Raph_PH / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Hiatus Kaiyote": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/Nai_Palm_HK_15.jpg/500px-Nai_Palm_HK_15.jpg",
    credit: "Sarah B. / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Nujabes": {
    url: "https://coverartarchive.org/release-group/f4a2bb45-6cc4-43a3-b501-84f9368e2759/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "Khruangbin": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Khruangbin_APEVicPark270518-29_%2827746140997%29.jpg/500px-Khruangbin_APEVicPark270518-29_%2827746140997%29.jpg",
    credit: "Raph_PH / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Boards of Canada": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/95/Boards_of_Canada_Warp_Lighthouse_Party_1999.jpg/500px-Boards_of_Canada_Warp_Lighthouse_Party_1999.jpg",
    credit: "The original uploader was Angular at English Wikipedia . / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Tame Impala": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/76/Tame_Impala-3760_%2818222291464%29.jpg/500px-Tame_Impala-3760_%2818222291464%29.jpg",
    credit: "Abby Gillardi / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Mac DeMarco": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/Mac_DeMarco_2019_%2848210650642%29_%28cropped%29.jpg/500px-Mac_DeMarco_2019_%2848210650642%29_%28cropped%29.jpg",
    credit: "Paul Carless from St Albans, UK / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Radiohead": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a1/RadioheadO2211125_composite.jpg/500px-RadioheadO2211125_composite.jpg",
    credit: "Raph_PH / Wikimedia Commons (CC BY 4.0)",
    source: "Wikimedia Commons",
  },
  "Daft Punk": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/db/Daft_Punk_in_2013.jpg/500px-Daft_Punk_in_2013.jpg",
    credit: "Sony Music Entertainment / Wikimedia Commons (CC BY 4.0)",
    source: "Wikimedia Commons",
  },
  "Phoebe Bridgers": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/BoygeniusKingstonEarly240823_%2829_of_45%29_%2853138924957%29_Cropped.jpg/500px-BoygeniusKingstonEarly240823_%2829_of_45%29_%2853138924957%29_Cropped.jpg",
    credit: "Raph_PH / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Slowdive": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1b/Slowdive_Primavera.jpg/500px-Slowdive_Primavera.jpg",
    credit: "Bene Riobó / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "Kendrick Lamar": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/32/Pulitzer2018-portraits-kendrick-lamar.jpg/500px-Pulitzer2018-portraits-kendrick-lamar.jpg",
    credit: "Fuzheado / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "Herbie Hancock": {
    url: "https://upload.wikimedia.org/wikipedia/commons/a/aa/Herbie_Hancock.jpg",
    credit: "pixgremlin: http://www.aworan.com c/o Pix Gremlin / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Charli xcx": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/Charli-XCX-2017.jpg/500px-Charli-XCX-2017.jpg",
    credit: "Raph_PH / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Tyler, The Creator": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Tyler%2C_The_Creator_%288048745695%29_%28cropped%29.jpg/500px-Tyler%2C_The_Creator_%288048745695%29_%28cropped%29.jpg",
    credit: "Incase from California, USA / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Bon Iver": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/96/Primavera19_-5_%2848986310977%29_%28cropped%29.jpg/500px-Primavera19_-5_%2848986310977%29_%28cropped%29.jpg",
    credit: "Raph_PH / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Caroline Polachek": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Caroline_Polachek_of_Chairlift%2C_2016.jpg/500px-Caroline_Polachek_of_Chairlift%2C_2016.jpg",
    credit: "https://www.flickr.com/people/94031922@N06 Treefort Music Fest / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "Fela Kuti": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/12/Fela_Kuti_circa_1986.jpg/500px-Fela_Kuti_circa_1986.jpg",
    credit: "Distributed by Celluloid Records / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
  "NewJeans": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/29/260611_NewJeans.png/500px-260611_NewJeans.png",
    credit: "Upload: dramatized / Wikimedia Commons (CC BY 4.0)",
    source: "Wikimedia Commons",
  },
  "Burial": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/Burial1.svg/500px-Burial1.svg.png",
    credit: "Original Burial design. / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
  "Kraftwerk": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e5/Kraftwerk_In_Chicago-01.jpg/500px-Kraftwerk_In_Chicago-01.jpg",
    credit: "SafeForWork / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "Gojira": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/95/Gojira_live_at_Unipol_Arena%2C_Bologna%2C_December_9th%2C_2016.jpg/500px-Gojira_live_at_Unipol_Arena%2C_Bologna%2C_December_9th%2C_2016.jpg",
    credit: "SuperVirtual / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "Fleetwood Mac": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Fleetwood_Mac_2009.jpg/500px-Fleetwood_Mac_2009.jpg",
    credit: "Weatherman90 at English Wikipedia / Wikimedia Commons (CC BY 3.0)",
    source: "Wikimedia Commons",
  },
  "Bad Bunny": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Bad_Bunny_2019_by_Glenn_Francis_%28cropped%29.jpg/500px-Bad_Bunny_2019_by_Glenn_Francis_%28cropped%29.jpg",
    credit: "Toglenn / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "Dolly Parton": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a3/Young-Dolly-Parton.jpg/500px-Young-Dolly-Parton.jpg",
    credit: "David Gahr / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
};

export const HOMEPAGE_ALBUM_ART: Record<string, HomepageArtwork> = {
  "newjeans|new jeans": {
    url: "https://coverartarchive.org/release-group/cad0949d-e2cc-4794-b4f0-1439907c1cbe/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "japanese breakfast|jubilee": {
    url: "https://coverartarchive.org/release-group/f4e55ff9-2fe6-417c-a631-f4cf528edc61/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "beach house|depression cherry": {
    url: "https://coverartarchive.org/release-group/3e613761-3657-4522-af40-20c67da9d2db/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "beach house|bloom": {
    url: "https://coverartarchive.org/release-group/f1390eec-a192-4d96-9943-bbc42a819588/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "the midnight|endless summer": {
    url: "https://coverartarchive.org/release-group/764fe9af-fff9-478a-bda3-b697e99d9047/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "mitski|be the cowboy": {
    url: "https://coverartarchive.org/release-group/18564a20-d557-4f7c-81e7-8d1d40a1be55/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "hiatus kaiyote|tawk tomahawk": {
    url: "https://coverartarchive.org/release-group/7f10dd09-bdbd-41b0-ba93-74ec9b825b6b/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "nujabes|modal soul": {
    url: "https://coverartarchive.org/release-group/f4a2bb45-6cc4-43a3-b501-84f9368e2759/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "mitski|the land is inhospitable and so are we": {
    url: "https://coverartarchive.org/release-group/242741bf-182e-45d9-9276-5af8d1b31ad9/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "hiatus kaiyote|mood valiant": {
    url: "https://coverartarchive.org/release-group/22440c59-8982-4aa3-b04e-f91973a4d7b2/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "boards of canada|music has the right to children": {
    url: "https://coverartarchive.org/release-group/17d74d52-c92b-3b8d-9f87-218ab2d1c4a0/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "mac demarco|salad days": {
    url: "https://coverartarchive.org/release-group/99c195d6-0247-48d0-83ab-640ecca7a74f/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "boards of canada|the campfire headphase": {
    url: "https://coverartarchive.org/release-group/401bc572-414c-3cb2-b2b8-fbef17eb9ab0/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "khruangbin|con todo el mundo": {
    url: "https://coverartarchive.org/release-group/62074290-985b-4220-a796-b752112e73c7/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "tame impala|currents": {
    url: "https://coverartarchive.org/release-group/08aa7a6c-3e43-4459-87b2-e47faf3a088a/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "radiohead|in rainbows": {
    url: "https://coverartarchive.org/release-group/6e335887-60ba-38f0-95af-fae7774336bf/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "mac demarco|2": {
    url: "https://coverartarchive.org/release-group/3ba00670-7a00-46d9-b9f4-80625438c058/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "herbie hancock|empyrean isles": {
    url: "https://coverartarchive.org/release-group/9df09ba5-e7d9-334c-8c26-fef56a88d67a/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "phoebe bridgers|punisher": {
    url: "https://coverartarchive.org/release-group/cf75fd5a-ca84-4371-94d7-27410360f06b/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "radiohead|kid a": {
    url: "https://coverartarchive.org/release-group/6ce5deab-be1a-4599-9e23-c21ea2ab10e8/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "slowdive|souvlaki": {
    url: "https://coverartarchive.org/release-group/9236f2e9-fbeb-46a2-b1f0-d46dc056239e/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "daft punk|random access memories": {
    url: "https://coverartarchive.org/release-group/aa997ea0-2936-40bd-884d-3af8a0e064dc/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "kendrick lamar|to pimp a butterfly": {
    url: "https://coverartarchive.org/release-group/d9103c72-3807-4378-9ce7-b6f3e8fdd547/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "caroline polachek|pang": {
    url: "https://coverartarchive.org/release-group/8c471a20-f7fe-4ccd-bfd8-045cde85ad18/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "khruangbin|mordechai": {
    url: "https://coverartarchive.org/release-group/53e6ec80-ddc7-4db8-80f8-5e081545c856/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "herbie hancock|head hunters": {
    url: "https://coverartarchive.org/release-group/322f18bb-5491-38e9-9044-c0a468651eec/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "bon iver|bon iver, bon iver": {
    url: "https://coverartarchive.org/release-group/2cb36662-3560-4b90-a0a5-7924ac039490/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "fela kuti|expensive shit": {
    url: "https://coverartarchive.org/release-group/b4de5252-4727-36ac-aa04-29a0fc0612a7/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "caroline polachek|desire, i want to turn into you": {
    url: "https://coverartarchive.org/release-group/20bbd8b3-35fa-4a29-9a94-13f4f01bf9ca/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "daft punk|discovery": {
    url: "https://coverartarchive.org/release-group/48117b90-a16e-34ca-a514-19c702df1158/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "phoebe bridgers|stranger in the alps": {
    url: "https://coverartarchive.org/release-group/0dac7ff9-b4d1-423e-bf6b-7d194abb0e14/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "charli xcx|brat": {
    url: "https://coverartarchive.org/release-group/229856ce-2a19-48bb-bba3-e00e35bae9a4/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "tyler, the creator|flower boy": {
    url: "https://coverartarchive.org/release-group/e248e931-c26c-4c94-aba2-2f89ce583901/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "burial|untrue": {
    url: "https://coverartarchive.org/release-group/fddedc4f-7a2e-3d7d-9ec5-1705c416f3f4/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "kendrick lamar|good kid, m.a.a.d city": {
    url: "https://coverartarchive.org/release-group/499c19c8-0dab-4824-884b-6191d145e95b/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "kraftwerk|the man-machine": {
    url: "https://coverartarchive.org/release-group/1abbb5cd-8d75-359d-8f01-21160f1a616f/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
};

export const HOMEPAGE_GENRE_ART: Record<string, HomepageArtwork> = {
  "indie rock": {
    url: "https://upload.wikimedia.org/wikipedia/commons/c/c8/Stevemalkmus%28by_Scott_Dudelson%29.jpg",
    credit: "Scott Dudelson / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "indie pop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Pure_Bathing_Culture_at_Cafe_Du_Nord_San_Francisco.jpg/500px-Pure_Bathing_Culture_at_Cafe_Du_Nord_San_Francisco.jpg",
    credit: "Audioboss / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "electronic": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f8/1st_commercial_Moog_synthesizer_%281964%2C_commissioned_by_the_Alwin_Nikolai_Dance_Theater_of_NY%29_%40_Stearns_Collection_%28Stearns_2035%29%2C_University_of_Michigan.jpg/500px-1st_commercial_Moog_synthesizer_%281964%2C_commissioned_by_the_Alwin_Nikolai_Dance_Theater_of_NY%29_%40_Stearns_Collection_%28Stearns_2035%29%2C_University_of_Michigan.jpg",
    credit: "Chad / Wikimedia Commons (CC BY-SA 2.0)",
    source: "Wikimedia Commons",
  },
  "dream pop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9c/Chris_Lush.jpeg/500px-Chris_Lush.jpeg",
    credit: "Xeper at German Wikipedia / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "art pop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8f/Caroline_Polachek_of_Chairlift%2C_2016.jpg/500px-Caroline_Polachek_of_Chairlift%2C_2016.jpg",
    credit: "https://www.flickr.com/people/94031922@N06 Treefort Music Fest / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "shoegaze": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f3/Slowdive_live_1992.jpg/500px-Slowdive_live_1992.jpg",
    credit: "Greg Neate / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "synthpop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Pet_Shop_Boys_live_i_Tivoli.JPG/500px-Pet_Shop_Boys_live_i_Tivoli.JPG",
    credit: "Jørgen Hans Maltesen / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "neo soul": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Erykah_badu-02-mika.jpg/500px-Erykah_badu-02-mika.jpg",
    credit: "Mika-photography / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "funk": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Earth_Wind_and_Fire.jpg/500px-Earth_Wind_and_Fire.jpg",
    credit: "Chris Hakkens / Wikimedia Commons (CC BY-SA 2.0)",
    source: "Wikimedia Commons",
  },
  "indie folk": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Noah_and_the_Whale_2010.jpg/500px-Noah_and_the_Whale_2010.jpg",
    credit: "Aurelien Guichard from London, United Kingdom / Wikimedia Commons (CC BY-SA 2.0)",
    source: "Wikimedia Commons",
  },
  "hip hop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/KRS-One_by_Wade_Grayson.jpg/500px-KRS-One_by_Wade_Grayson.jpg",
    credit: "Wade Grayson from Mississippi, United States / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "electropop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2b/Miami_Horror_performing.jpg/500px-Miami_Horror_performing.jpg",
    credit: "Michael Spencer / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "pop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/Zara_Larsson_%40_The_Observatory_OC_05_02_2019_%2848498569766%29.jpg/500px-Zara_Larsson_%40_The_Observatory_OC_05_02_2019_%2848498569766%29.jpg",
    credit: "Justin Higuchi from Los Angeles, CA, USA / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "synthwave": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Perturbator_-_Rock_am_Ring_2017-AL6980.jpg/500px-Perturbator_-_Rock_am_Ring_2017-AL6980.jpg",
    credit: "Andreas Lawen, Fotandi / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "retrowave": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bb/Perturbator_-_Rock_am_Ring_2017-AL6980.jpg/500px-Perturbator_-_Rock_am_Ring_2017-AL6980.jpg",
    credit: "Andreas Lawen, Fotandi / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "future soul": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/Nai_Palm_HK_15.jpg/500px-Nai_Palm_HK_15.jpg",
    credit: "Sarah B. / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "r&b": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6c/Nai_Palm_HK_15.jpg/500px-Nai_Palm_HK_15.jpg",
    credit: "Sarah B. / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "lo-fi hip hop": {
    url: "https://coverartarchive.org/release-group/f4a2bb45-6cc4-43a3-b501-84f9368e2759/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "jazz rap": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Tribe_2009.jpg/500px-Tribe_2009.jpg",
    credit: "Chalice L. / Wikimedia Commons (CC BY-SA 2.0)",
    source: "Wikimedia Commons",
  },
  "chillhop": {
    url: "https://coverartarchive.org/release-group/f4a2bb45-6cc4-43a3-b501-84f9368e2759/front-250",
    credit: "Cover Art Archive",
    source: "Cover Art Archive",
  },
  "psychedelic soul": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Khruangbin_APEVicPark270518-29_%2827746140997%29.jpg/500px-Khruangbin_APEVicPark270518-29_%2827746140997%29.jpg",
    credit: "Raph_PH / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "surf rock": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/FGF_museum_03._Surf_guitar_example.jpg/500px-FGF_museum_03._Surf_guitar_example.jpg",
    credit: "Mr. Littlehand / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "idm": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/Aphex_Twin_ilosaarirock_2011.jpg/500px-Aphex_Twin_ilosaarirock_2011.jpg",
    credit: "Ville Hyvönen / Wikimedia Commons (CC BY-SA 2.0)",
    source: "Wikimedia Commons",
  },
  "ambient": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Minimoog_Voyager_XL%2C_owned_by_Brian_Eno.jpg/500px-Minimoog_Voyager_XL%2C_owned_by_Brian_Eno.jpg",
    credit: "Gina Collecchia / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "psychedelic rock": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/Doors007_c.png/500px-Doors007_c.png",
    credit: "JustRadley / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
  "neo-psychedelic": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d2/Animal_Collective-3.jpg/500px-Animal_Collective-3.jpg",
    credit: "adrigu / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "jangle pop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/1967_Rickenbacker_360-12_12_string_electric_guitar_owned_and_photographed_by_Greg_Field.jpg/500px-1967_Rickenbacker_360-12_12_string_electric_guitar_owned_and_photographed_by_Greg_Field.jpg",
    credit: "Outerrealm / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "slacker rock": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/Mac_DeMarco_2019_%2848210650642%29_%28cropped%29.jpg/500px-Mac_DeMarco_2019_%2848210650642%29_%28cropped%29.jpg",
    credit: "Paul Carless from St Albans, UK / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "art rock": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d6/Roxy_Music_band.jpg/500px-Roxy_Music_band.jpg",
    credit: "Jean-Luc / Wikimedia Commons (CC BY-SA 2.0)",
    source: "Wikimedia Commons",
  },
  "alternative rock": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Sonic_Youth_live_20050707.jpg/500px-Sonic_Youth_live_20050707.jpg",
    credit: "No machine-readable author provided. Andersju assumed (based on copyright claims). / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "experimental rock": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/68/Sonic_Youth_live_20050707.jpg/500px-Sonic_Youth_live_20050707.jpg",
    credit: "No machine-readable author provided. Andersju assumed (based on copyright claims). / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "french house": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/DaftAlive.jpeg/500px-DaftAlive.jpeg",
    credit: "Fabio Venni from London, UK / Wikimedia Commons (CC BY-SA 2.0)",
    source: "Wikimedia Commons",
  },
  "disco": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/Disco_TGI_Bar_by_John_Vance.jpg/500px-Disco_TGI_Bar_by_John_Vance.jpg",
    credit: "John Vance / Wikimedia Commons (CC BY-SA 2.0)",
    source: "Wikimedia Commons",
  },
  "singer-songwriter": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/28/Joan_Baez_Bob_Dylan_crop.jpg/500px-Joan_Baez_Bob_Dylan_crop.jpg",
    credit: "Rowland Scherman / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
  "noise pop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c0/The_Jesus_and_Mary_Chain_%2849390321336%29.jpg/500px-The_Jesus_and_Mary_Chain_%2849390321336%29.jpg",
    credit: "Paul Hudson from United Kingdom / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "conscious hip hop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/32/Pulitzer2018-portraits-kendrick-lamar.jpg/500px-Pulitzer2018-portraits-kendrick-lamar.jpg",
    credit: "Fuzheado / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "west coast rap": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/18/Kendrick_Lamar_%40_Grosse_Freiheit_36%2C_Hamburg_%289498448120%29_%28cropped%29.jpg/500px-Kendrick_Lamar_%40_Grosse_Freiheit_36%2C_Hamburg_%289498448120%29_%28cropped%29.jpg",
    credit: "hds / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "jazz": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Louis_Armstrong_restored.jpg/500px-Louis_Armstrong_restored.jpg",
    credit: "World-Telegram staff photographer / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
  "jazz funk": {
    url: "https://upload.wikimedia.org/wikipedia/commons/a/aa/Herbie_Hancock.jpg",
    credit: "pixgremlin: http://www.aworan.com c/o Pix Gremlin / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "hard bop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/Art_Blakey_and_the_Jazz_Messengers_in_the_Kurzaal_Concert_Hall_in_Den_Haag%2C_30.03.1963_-_10.jpg/500px-Art_Blakey_and_the_Jazz_Messengers_in_the_Kurzaal_Concert_Hall_in_Den_Haag%2C_30.03.1963_-_10.jpg",
    credit: "Fotopersbureau De Boer / Wikimedia Commons (CC0)",
    source: "Wikimedia Commons",
  },
  "hyperpop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4b/100_Gecs_%40_930_Club%2C_10-29-2021.jpg/500px-100_Gecs_%40_930_Club%2C_10-29-2021.jpg",
    credit: "Mcrsftdog / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "alternative hip hop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4d/Tyler%2C_The_Creator_%288048745695%29_%28cropped%29.jpg/500px-Tyler%2C_The_Creator_%288048745695%29_%28cropped%29.jpg",
    credit: "Incase from California, USA / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "folk": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Bartok_recording_folk_music.jpg/500px-Bartok_recording_folk_music.jpg",
    credit: "Unknown author Unknown author / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
  "chamber pop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/53/Tindersticks_3.jpg/500px-Tindersticks_3.jpg",
    credit: "Gergely Csatari / Wikimedia Commons (CC BY-SA 2.0)",
    source: "Wikimedia Commons",
  },
  "afrobeat": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Kalakuta_Queens.jpg/500px-Kalakuta_Queens.jpg",
    credit: "Ozor zamani / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "afro-funk": {
    url: "https://upload.wikimedia.org/wikipedia/commons/1/11/Fela_Kuti_%28cropped%29.jpg",
    credit: "derivative work: Klausness ( ✍ ) WAÏPA_FELA_KUTI.JPG : MOI MEME / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "k-pop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e1/K-pop_boybands.jpg/500px-K-pop_boybands.jpg",
    credit: "A1candidate / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "dance pop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b2/SpiceGirlsToronto.jpg/500px-SpiceGirlsToronto.jpg",
    credit: "Alanisfan2002 ( talk ) / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
  "uk garage": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0d/Roam%2C_Toronto%2C_uk_garage_producer.jpg/500px-Roam%2C_Toronto%2C_uk_garage_producer.jpg",
    credit: "Thehiredgunphotography / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "dubstep": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3b/DJ_Hatcha_2008.jpg/500px-DJ_Hatcha_2008.jpg",
    credit: "James Starkey / Wikimedia Commons (CC BY 2.0)",
    source: "Wikimedia Commons",
  },
  "krautrock": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/aa/070921-Nektar-01.jpg/500px-070921-Nektar-01.jpg",
    credit: "BlueBreezeWiki / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "death metal": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/01/20140607_Gelsenkirchen_RockHard_0423.jpg/500px-20140607_Gelsenkirchen_RockHard_0423.jpg",
    credit: "© Markus Felix ( talk to me ) / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "progressive metal": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dd/Dream_Theater_Live_in_Argentina_03-03-08.jpg/500px-Dream_Theater_Live_in_Argentina_03-03-08.jpg",
    credit: "dxburbuja / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
  "metal": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/95/Gojira_live_at_Unipol_Arena%2C_Bologna%2C_December_9th%2C_2016.jpg/500px-Gojira_live_at_Unipol_Arena%2C_Bologna%2C_December_9th%2C_2016.jpg",
    credit: "SuperVirtual / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "soft rock": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/67/1967_Mamas_and_Papas.JPG/500px-1967_Mamas_and_Papas.JPG",
    credit: "ABC Television / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
  "classic rock": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/Fleetwood_Mac_2009.jpg/500px-Fleetwood_Mac_2009.jpg",
    credit: "Weatherman90 at English Wikipedia / Wikimedia Commons (CC BY 3.0)",
    source: "Wikimedia Commons",
  },
  "yacht rock": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4b/Beach_Boys_Good_Vibrations_from_Central_Park_1971.jpg/500px-Beach_Boys_Good_Vibrations_from_Central_Park_1971.jpg",
    credit: "ABC Television / Wikimedia Commons (Public domain)",
    source: "Wikimedia Commons",
  },
  "reggaeton": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Adassa_in_2021.png/500px-Adassa_in_2021.png",
    credit: "Aussie Disney Girl / Wikimedia Commons (CC BY 3.0)",
    source: "Wikimedia Commons",
  },
  "latin trap": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b1/Bad_Bunny_2019_by_Glenn_Francis_%28cropped%29.jpg/500px-Bad_Bunny_2019_by_Glenn_Francis_%28cropped%29.jpg",
    credit: "Toglenn / Wikimedia Commons (CC BY-SA 4.0)",
    source: "Wikimedia Commons",
  },
  "latin pop": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fa/Shakira_-_La_Coru%C3%B1a_%28Oral_Fixation_Tour%29.JPG/500px-Shakira_-_La_Coru%C3%B1a_%28Oral_Fixation_Tour%29.JPG",
    credit: "Alejandro Bárcenas / Wikimedia Commons (CC BY 2.5)",
    source: "Wikimedia Commons",
  },
  "country": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/91/Riders_January_2006_2.jpg/500px-Riders_January_2006_2.jpg",
    credit: "No machine-readable author provided. Rossstatham assumed (based on copyright claims). / Wikimedia Commons (CC BY-SA 2.5)",
    source: "Wikimedia Commons",
  },
  "bluegrass": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2e/Bluegrass_group_jamming.jpg/500px-Bluegrass_group_jamming.jpg",
    credit: "Original uploader was Quadell at en.wikipedia / Wikimedia Commons (CC BY-SA 3.0)",
    source: "Wikimedia Commons",
  },
  "americana": {
    url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/70/Annagail_at_Lynne_Sherwood_Stadium.jpg/500px-Annagail_at_Lynne_Sherwood_Stadium.jpg",
    credit: "A Jay Dylan / Wikimedia Commons (CC0)",
    source: "Wikimedia Commons",
  },
};
