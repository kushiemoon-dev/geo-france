# Rapport de couverture des notices

Source : catalogue WFS `SCAN_F_GEOL50_CATALOG` (noms et emprises) et BD Charm-50 2019 (polygones `S_FGEOL` par région). Une feuille est rattachée à une région quand celle-ci couvre au moins 1 % de son aire. Si aucune région n'atteint ce seuil, la feuille va à la région de plus grande fraction.

## Liens en http

Les liens de notices sont en http : `ficheinfoterre.brgm.fr` refuse le https (port 443 fermé). La bascule se fait en changeant la constante `NOTICE_BASE_URL` dans `scripts/lib/catalogue.mjs`.

## Comptes

| Mesure | Nombre |
| --- | --- |
| Feuilles | 1059 |
| Rattachées à au moins une région | 1059 |
| Sans région | 0 |
| Dans plusieurs régions | 194 |

| Région | Feuilles |
| --- | --- |
| auvergne-rhone-alpes | 158 |
| bourgogne-franche-comte | 112 |
| bretagne | 73 |
| centre-val-de-loire | 98 |
| corse | 21 |
| grand-est | 129 |
| hauts-de-france | 78 |
| ile-de-france | 34 |
| normandie | 75 |
| nouvelle-aquitaine | 181 |
| occitanie | 156 |
| pays-de-la-loire | 78 |
| provence-alpes-cote-dazur | 72 |

## Feuilles sans région

Aucune.

## Feuilles dans plusieurs régions

| Feuille | Nom | Régions |
| --- | --- | --- |
| 0032 | Saint-Valery-sur-Somme – Eu | hauts-de-france, normandie |
| 0044 | Gamaches | hauts-de-france, normandie |
| 0051 | Hirson | grand-est, hauts-de-france |
| 0060 | Neufchâtel | hauts-de-france, normandie |
| 0067 | Rozoy-sur-Serre | grand-est, hauts-de-france |
| 0078 | Forges-les-Eaux | hauts-de-france, normandie |
| 0085 | Château-Porcien | grand-est, hauts-de-france |
| 0101 | Gournay | hauts-de-france, normandie |
| 0107 | Craonne | grand-est, hauts-de-france |
| 0108 | Asfeld | grand-est, hauts-de-france |
| 0125 | Gisors | hauts-de-france, ile-de-france, normandie |
| 0126 | Méru | hauts-de-france, ile-de-france |
| 0127 | Creil | hauts-de-france, ile-de-france |
| 0131 | Fismes | grand-est, hauts-de-france |
| 0151 | Mantes-la-Jolie | ile-de-france, normandie |
| 0153 | L'Isle-Adam | hauts-de-france, ile-de-france |
| 0154 | Dammartin-en-Goële | hauts-de-france, ile-de-france |
| 0155 | Meaux | hauts-de-france, ile-de-france |
| 0157 | Épernay | grand-est, hauts-de-france |
| 0180 | Saint-André-de-l'Eure | centre-val-de-loire, normandie |
| 0181 | Houdan | centre-val-de-loire, ile-de-france, normandie |
| 0186 | Montmirail | grand-est, hauts-de-france, ile-de-france |
| 0208 | Baie du Mont-Saint-Michel | bretagne, normandie |
| 0215 | Verneuil | centre-val-de-loire, normandie |
| 0216 | Dreux | centre-val-de-loire, normandie |
| 0217 | Nogent-le-Roi | centre-val-de-loire, ile-de-france |
| 0222 | Esternay | grand-est, ile-de-france |
| 0246 | Dol-de-Bretagne | bretagne, normandie |
| 0247 | Saint-Hilaire-du-Harcouët | bretagne, normandie |
| 0248 | Landivy | bretagne, normandie, pays-de-la-loire |
| 0249 | Domfront | normandie, pays-de-la-loire |
| 0250 | La Ferté-Macé | normandie, pays-de-la-loire |
| 0251 | Alençon | normandie, pays-de-la-loire |
| 0253 | La Loupe | centre-val-de-loire, normandie |
| 0255 | Chartres | centre-val-de-loire, ile-de-france |
| 0256 | Dourdan | centre-val-de-loire, ile-de-france |
| 0260 | Provins | grand-est, ile-de-france |
| 0284 | Ernée | bretagne, pays-de-la-loire |
| 0286 | Villaines-la-Juhel | normandie, pays-de-la-loire |
| 0287 | Fresnay-sur-Sarthe | normandie, pays-de-la-loire |
| 0288 | Mamers | normandie, pays-de-la-loire |
| 0289 | Nogent-le-Rotrou | centre-val-de-loire, normandie |
| 0292 | Méréville | centre-val-de-loire, ile-de-france |
| 0293 | Malesherbes | centre-val-de-loire, ile-de-france |
| 0295 | Montereau-Fault-Yonne | bourgogne-franche-comte, ile-de-france |
| 0296 | Sergines | bourgogne-franche-comte, grand-est, ile-de-france |
| 0297 | Estissac | bourgogne-franche-comte, grand-est |
| 0319 | Laval | bretagne, pays-de-la-loire |
| 0324 | Authon-du-Perche | centre-val-de-loire, normandie, pays-de-la-loire |
| 0328 | Pithiviers | centre-val-de-loire, ile-de-france |
| 0329 | Château-Landon | centre-val-de-loire, ile-de-france |
| 0330 | Chéroy | bourgogne-franche-comte, centre-val-de-loire, ile-de-france |
| 0332 | Aix-en-Othe | bourgogne-franche-comte, grand-est |
| 0354 | La Guerche-de-Bretagne | bretagne, pays-de-la-loire |
| 0355 | Cossé-le-Vivien | bretagne, pays-de-la-loire |
| 0360 | Saint-Calais | centre-val-de-loire, pays-de-la-loire |
| 0366 | Courtenay | bourgogne-franche-comte, centre-val-de-loire |
| 0368 | Saint-Florentin | bourgogne-franche-comte, grand-est |
| 0369 | Chaource | bourgogne-franche-comte, grand-est |
| 0370 | Les Riceys | bourgogne-franche-comte, grand-est |
| 0371 | Châteauvillain | bourgogne-franche-comte, grand-est |
| 0374 | Monthureux-sur-Saône | bourgogne-franche-comte, grand-est |
| 0375 | Plombières-les-Bains | bourgogne-franche-comte, grand-est |
| 0376 | Remiremont | bourgogne-franche-comte, grand-est |
| 0388 | Bain-de-Bretagne | bretagne, pays-de-la-loire |
| 0389 | Châteaubriant | bretagne, pays-de-la-loire |
| 0394 | La Chartre-sur-le-Loir | centre-val-de-loire, pays-de-la-loire |
| 0395 | Vendôme | centre-val-de-loire, pays-de-la-loire |
| 0400 | Châtillon-Coligny | bourgogne-franche-comte, centre-val-de-loire |
| 0401 | Bléneau | bourgogne-franche-comte, centre-val-de-loire |
| 0406 | Recey-sur-Ource | bourgogne-franche-comte, grand-est |
| 0408 | Fayl-Billot | bourgogne-franche-comte, grand-est |
| 0409 | Jussey | bourgogne-franche-comte, grand-est |
| 0411 | Giromagny | bourgogne-franche-comte, grand-est |
| 0412 | Thann | bourgogne-franche-comte, grand-est |
| 0419 | Redon | bretagne, pays-de-la-loire |
| 0425 | Le Lude | centre-val-de-loire, pays-de-la-loire |
| 0426 | Château-du-Loir | centre-val-de-loire, pays-de-la-loire |
| 0433 | Saint-Fargeau | bourgogne-franche-comte, centre-val-de-loire |
| 0439 | Is-sur-Tille | bourgogne-franche-comte, grand-est |
| 0440 | Champlitte | bourgogne-franche-comte, grand-est |
| 0444 | Belfort | bourgogne-franche-comte, grand-est |
| 0449 | La Roche-Bernard | bretagne, pays-de-la-loire |
| 0456 | Noyant | centre-val-de-loire, pays-de-la-loire |
| 0464 | Cosne-sur-Loire | bourgogne-franche-comte, centre-val-de-loire |
| 0475 | Delle | bourgogne-franche-comte, grand-est |
| 0486 | Chinon | centre-val-de-loire, pays-de-la-loire |
| 0494 | La Charité | bourgogne-franche-comte, centre-val-de-loire |
| 0510 | Cholet | nouvelle-aquitaine, pays-de-la-loire |
| 0511 | Vihiers | nouvelle-aquitaine, pays-de-la-loire |
| 0512 | Montreuil-Bellay | nouvelle-aquitaine, pays-de-la-loire |
| 0513 | Loudun | centre-val-de-loire, nouvelle-aquitaine |
| 0514 | Sainte-Maure-de-Touraine | centre-val-de-loire, nouvelle-aquitaine |
| 0521 | Nevers | bourgogne-franche-comte, centre-val-de-loire |
| 0537 | Les Herbiers | nouvelle-aquitaine, pays-de-la-loire |
| 0540 | Lencloître | centre-val-de-loire, nouvelle-aquitaine |
| 0541 | Châtellerault | centre-val-de-loire, nouvelle-aquitaine |
| 0542 | Preuilly | centre-val-de-loire, nouvelle-aquitaine |
| 0548 | Sancoins | bourgogne-franche-comte, centre-val-de-loire |
| 0564 | Moncoutant | nouvelle-aquitaine, pays-de-la-loire |
| 0568 | Le Blanc | centre-val-de-loire, nouvelle-aquitaine |
| 0573 | Charenton-du-Cher | auvergne-rhone-alpes, centre-val-de-loire |
| 0574 | Lurcy-Lévis | auvergne-rhone-alpes, bourgogne-franche-comte, centre-val-de-loire |
| 0575 | Dornes | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0576 | Bourbon-Lancy | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0587 | Coulonges-sur-l'Autize | nouvelle-aquitaine, pays-de-la-loire |
| 0591 | La Trimouille | centre-val-de-loire, nouvelle-aquitaine |
| 0592 | Bélâbre | centre-val-de-loire, nouvelle-aquitaine |
| 0595 | Châteaumeillant | auvergne-rhone-alpes, centre-val-de-loire |
| 0596 | Hérisson | auvergne-rhone-alpes, centre-val-de-loire |
| 0599 | Dompierre-sur-Besbre | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0600 | Paray-le-Monial | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0602 | Tournus | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0603 | Montpont-en-Bresse | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0608 | L'Aiguillon-sur-Mer | nouvelle-aquitaine, pays-de-la-loire |
| 0609 | Marans | nouvelle-aquitaine, pays-de-la-loire |
| 0610 | Niort | nouvelle-aquitaine, pays-de-la-loire |
| 0615 | Saint-Sulpice-les-Feuilles | centre-val-de-loire, nouvelle-aquitaine |
| 0616 | Dun-le-Palestel | centre-val-de-loire, nouvelle-aquitaine |
| 0617 | Aigurande | centre-val-de-loire, nouvelle-aquitaine |
| 0618 | Boussac | auvergne-rhone-alpes, centre-val-de-loire, nouvelle-aquitaine |
| 0622 | Le Donjon | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0623 | Charolles | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0624 | Cluny | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0625 | Mâcon | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0626 | Saint-Amour | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0627 | Moirans-en-Montagne | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0628 | Saint-Claude | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0644 | Montaigut-en-Combraille | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0647 | Lapalisse | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0648 | Charlieu | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0649 | Beaujeu | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0650 | Belleville | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0668 | Saint-Gervais-d'Auvergne | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0691 | Felletin | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0715 | Ussel | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0739 | Bort-les-Orgues | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0763 | Mauriac | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0785 | Brive-la-Gaillarde | nouvelle-aquitaine, occitanie |
| 0786 | Argentat | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0787 | Pleaux | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0798 | La Grave | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0799 | Névache – Bardonecchia – Modane | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0808 | Sarlat-la-Canéda | nouvelle-aquitaine, occitanie |
| 0809 | Souillac | nouvelle-aquitaine, occitanie |
| 0810 | Saint-Céré | auvergne-rhone-alpes, nouvelle-aquitaine, occitanie |
| 0812 | Vic-sur-Cère | auvergne-rhone-alpes, occitanie |
| 0813 | Chaudes-Aigues | auvergne-rhone-alpes, occitanie |
| 0814 | Saugues | auvergne-rhone-alpes, occitanie |
| 0815 | Cayres | auvergne-rhone-alpes, occitanie |
| 0821 | La Mure | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0822 | Saint-Christophe-en-Oisans | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0832 | Gourdon | nouvelle-aquitaine, occitanie |
| 0834 | Lacapelle-Marival | auvergne-rhone-alpes, occitanie |
| 0835 | Maurs | auvergne-rhone-alpes, occitanie |
| 0836 | Entraygues-sur-Truyère | auvergne-rhone-alpes, occitanie |
| 0837 | Nasbinals | auvergne-rhone-alpes, occitanie |
| 0839 | Langogne | auvergne-rhone-alpes, occitanie |
| 0844 | Mens | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0845 | Saint-Bonnet | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0855 | Fumel | nouvelle-aquitaine, occitanie |
| 0856 | Puy-l'Évêque | nouvelle-aquitaine, occitanie |
| 0863 | Le Bleymard | auvergne-rhone-alpes, occitanie |
| 0864 | Largentière | auvergne-rhone-alpes, occitanie |
| 0868 | Luc-en-Diois | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0879 | Penne-d'Agenais | nouvelle-aquitaine, occitanie |
| 0888 | Bessèges | auvergne-rhone-alpes, occitanie |
| 0889 | Bourg-Saint-Andéol | auvergne-rhone-alpes, occitanie, provence-alpes-cote-dazur |
| 0890 | Valréas | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0891 | Nyons | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0892 | Serres | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0903 | Valence-d'Agen | nouvelle-aquitaine, occitanie |
| 0913 | Pont-Saint-Esprit | occitanie, provence-alpes-cote-dazur |
| 0914 | Orange | auvergne-rhone-alpes, occitanie, provence-alpes-cote-dazur |
| 0915 | Vaison-la-Romaine | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0916 | Séderon | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0926 | Cazaubon | nouvelle-aquitaine, occitanie |
| 0927 | Montréal-du-Gers | nouvelle-aquitaine, occitanie |
| 0928 | Condom | nouvelle-aquitaine, occitanie |
| 0929 | Saint-Nicolas-de-la-Grave | nouvelle-aquitaine, occitanie |
| 0940 | Avignon | occitanie, provence-alpes-cote-dazur |
| 0952 | Nogaro | nouvelle-aquitaine, occitanie |
| 0953 | Eauze | nouvelle-aquitaine, occitanie |
| 0965 | Nîmes | occitanie, provence-alpes-cote-dazur |
| 0966 | Châteaurenard | occitanie, provence-alpes-cote-dazur |
| 0979 | Aire-sur-l'Adour | nouvelle-aquitaine, occitanie |
| 0992 | Arles | occitanie, provence-alpes-cote-dazur |
| 1005 | Lembeye | nouvelle-aquitaine, occitanie |
| 1017 | Le Grau-du-Roi | occitanie, provence-alpes-cote-dazur |
| 1018 | Saintes-Maries-de-la-Mer | occitanie, provence-alpes-cote-dazur |
| 1030 | Morlaas | nouvelle-aquitaine, occitanie |
| 1031 | Tarbes | nouvelle-aquitaine, occitanie |
| 1052 | Lourdes | nouvelle-aquitaine, occitanie |
| 1070 | Argelès-Gazost | nouvelle-aquitaine, occitanie |

## Changements par rapport à l'ancienne liste

| Feuille | Nom | Ancienne région | Nouvelles régions |
| --- | --- | --- | --- |
| 0032 | Saint-Valery-sur-Somme – Eu | hauts-de-france | hauts-de-france, normandie |
| 0042 | Dieppe-Ouest | absente | normandie |
| 0043 | Dieppe-Est | absente | normandie |
| 0044 | Gamaches | hauts-de-france | hauts-de-france, normandie |
| 0051 | Hirson | hauts-de-france | grand-est, hauts-de-france |
| 0057 | Fécamp | ile-de-france | normandie |
| 0058 | Doudeville | ile-de-france | normandie |
| 0059 | Londinières | ile-de-france | normandie |
| 0060 | Neufchâtel | hauts-de-france | hauts-de-france, normandie |
| 0067 | Rozoy-sur-Serre | hauts-de-france | grand-est, hauts-de-france |
| 0072 | Cherbourg | ile-de-france | normandie |
| 0073 | Saint-Vaast-la-Hougue | ile-de-france | normandie |
| 0074 | Montivilliers-Étretat | ile-de-france | normandie |
| 0075 | Bolbec | ile-de-france | normandie |
| 0076 | Yvetot | ile-de-france | normandie |
| 0077 | Saint-Saëns | ile-de-france | normandie |
| 0078 | Forges-les-Eaux | hauts-de-france | hauts-de-france, normandie |
| 0085 | Château-Porcien | hauts-de-france | grand-est, hauts-de-france |
| 0093 | Bricquebec | ile-de-france | normandie |
| 0094 | Sainte-Mère-Église | ile-de-france | normandie |
| 0095 | Grandcamp-Maisy | ile-de-france | normandie |
| 0097 | Le Havre | ile-de-france | normandie |
| 0098 | Pont-Audemer | ile-de-france | normandie |
| 0099 | Rouen-Ouest | ile-de-france | normandie |
| 0100 | Rouen-Est | ile-de-france | normandie |
| 0101 | Gournay | hauts-de-france | hauts-de-france, normandie |
| 0107 | Craonne | hauts-de-france | grand-est, hauts-de-france |
| 0108 | Asfeld | hauts-de-france | grand-est, hauts-de-france |
| 0116 | La Haye-du-Puits | ile-de-france | normandie |
| 0117 | Carentan | ile-de-france | normandie |
| 0118 | Balleroy | ile-de-france | normandie |
| 0119 | Bayeux – Courseulles-sur-Mer | ile-de-france | normandie |
| 0120 | Caen | ile-de-france | normandie |
| 0121 | Lisieux | ile-de-france | normandie |
| 0122 | Brionne | ile-de-france | normandie |
| 0123 | Elbeuf | ile-de-france | normandie |
| 0124 | Les Andelys | ile-de-france | normandie |
| 0125 | Gisors | ile-de-france | hauts-de-france, ile-de-france, normandie |
| 0126 | Méru | ile-de-france | hauts-de-france, ile-de-france |
| 0127 | Creil | ile-de-france | hauts-de-france, ile-de-france |
| 0128 | Senlis | ile-de-france | hauts-de-france |
| 0131 | Fismes | hauts-de-france | grand-est, hauts-de-france |
| 0132 | Reims | hauts-de-france | grand-est |
| 0142 | Coutances | ile-de-france | normandie |
| 0143 | Saint-Lô | ile-de-france | normandie |
| 0144 | Torigni-sur-Vire | ile-de-france | normandie |
| 0145 | Villers-Bocage | ile-de-france | normandie |
| 0146 | Mézidon | ile-de-france | normandie |
| 0147 | Livarot | ile-de-france | normandie |
| 0148 | Bernay | ile-de-france | normandie |
| 0149 | Beaumont-le-Roger | ile-de-france | normandie |
| 0150 | Évreux | ile-de-france | normandie |
| 0151 | Mantes-la-Jolie | ile-de-france | ile-de-france, normandie |
| 0153 | L'Isle-Adam | ile-de-france | hauts-de-france, ile-de-france |
| 0154 | Dammartin-en-Goële | ile-de-france | hauts-de-france, ile-de-france |
| 0155 | Meaux | ile-de-france | hauts-de-france, ile-de-france |
| 0156 | Château-Thierry | ile-de-france | hauts-de-france |
| 0157 | Épernay | hauts-de-france | grand-est, hauts-de-france |
| 0158 | Avize | hauts-de-france | grand-est |
| 0170 | Perros-Guirec | bourgogne-franche-comte | bretagne |
| 0171 | Tréguier | bourgogne-franche-comte | bretagne |
| 0172 | Granville | ile-de-france | normandie |
| 0173 | Villedieu-les-Poêles | ile-de-france | normandie |
| 0174 | Vire | ile-de-france | normandie |
| 0175 | Condé-sur-Noireau | ile-de-france | normandie |
| 0176 | Falaise | ile-de-france | normandie |
| 0177 | Vimoutiers | ile-de-france | normandie |
| 0178 | Rugles | ile-de-france | normandie |
| 0179 | Breteuil-sur-Iton | ile-de-france | normandie |
| 0180 | Saint-André-de-l'Eure | ile-de-france | centre-val-de-loire, normandie |
| 0181 | Houdan | ile-de-france | centre-val-de-loire, ile-de-france, normandie |
| 0186 | Montmirail | ile-de-france | grand-est, hauts-de-france, ile-de-france |
| 0187 | Montmort | hauts-de-france | grand-est |
| 0200 | Plouguerneau | bourgogne-franche-comte | bretagne |
| 0201 | Saint-Pol-de-Léon | bourgogne-franche-comte | bretagne |
| 0202 | Plestin-les-Grèves | bourgogne-franche-comte | bretagne |
| 0203 | Lannion | bourgogne-franche-comte | bretagne |
| 0204 | Pontrieux | bourgogne-franche-comte | bretagne |
| 0206 | Saint-Cast | bourgogne-franche-comte | bretagne |
| 0207 | Saint-Malo | bourgogne-franche-comte | bretagne |
| 0208 | Baie du Mont-Saint-Michel | ile-de-france | bretagne, normandie |
| 0209 | Avranches | ile-de-france | normandie |
| 0210 | Mortain | ile-de-france | normandie |
| 0211 | Flers-de-l'Orne | ile-de-france | normandie |
| 0212 | Argentan | ile-de-france | normandie |
| 0213 | Sées | ile-de-france | normandie |
| 0214 | L'Aigle | ile-de-france | normandie |
| 0215 | Verneuil | ile-de-france | centre-val-de-loire, normandie |
| 0216 | Dreux | centre-val-de-loire | centre-val-de-loire, normandie |
| 0217 | Nogent-le-Roi | ile-de-france | centre-val-de-loire, ile-de-france |
| 0222 | Esternay | ile-de-france | grand-est, ile-de-france |
| 0237 | Plouarzel | bourgogne-franche-comte | bretagne |
| 0238 | Plabennec | bourgogne-franche-comte | bretagne |
| 0239 | Landerneau | bourgogne-franche-comte | bretagne |
| 0240 | Morlaix | bourgogne-franche-comte | bretagne |
| 0241 | Belle-Isle-en-Terre | bourgogne-franche-comte | bretagne |
| 0242 | Guingamp | bourgogne-franche-comte | bretagne |
| 0243 | Saint-Brieuc | bourgogne-franche-comte | bretagne |
| 0244 | Lamballe | bourgogne-franche-comte | bretagne |
| 0245 | Dinan | bourgogne-franche-comte | bretagne |
| 0246 | Dol-de-Bretagne | bourgogne-franche-comte | bretagne, normandie |
| 0247 | Saint-Hilaire-du-Harcouët | ile-de-france | bretagne, normandie |
| 0248 | Landivy | pays-de-la-loire | bretagne, normandie, pays-de-la-loire |
| 0249 | Domfront | ile-de-france | normandie, pays-de-la-loire |
| 0250 | La Ferté-Macé | ile-de-france | normandie, pays-de-la-loire |
| 0251 | Alençon | ile-de-france | normandie, pays-de-la-loire |
| 0252 | Mortagne-au-Perche | ile-de-france | normandie |
| 0253 | La Loupe | centre-val-de-loire | centre-val-de-loire, normandie |
| 0255 | Chartres | ile-de-france | centre-val-de-loire, ile-de-france |
| 0256 | Dourdan | ile-de-france | centre-val-de-loire, ile-de-france |
| 0260 | Provins | ile-de-france | grand-est, ile-de-france |
| 0273 | Le Conquet | bourgogne-franche-comte | bretagne |
| 0274 | Brest | bourgogne-franche-comte | bretagne |
| 0275 | Le Faou | bourgogne-franche-comte | bretagne |
| 0276 | Huelgoat | bourgogne-franche-comte | bretagne |
| 0277 | Carhaix-Plouguer | bourgogne-franche-comte | bretagne |
| 0278 | Quintin | bourgogne-franche-comte | bretagne |
| 0279 | Moncontour | bourgogne-franche-comte | bretagne |
| 0280 | Broons | bourgogne-franche-comte | bretagne |
| 0281 | Caulnes | bourgogne-franche-comte | bretagne |
| 0282 | Combourg | bourgogne-franche-comte | bretagne |
| 0283 | Fougères | bourgogne-franche-comte | bretagne |
| 0284 | Ernée | pays-de-la-loire | bretagne, pays-de-la-loire |
| 0286 | Villaines-la-Juhel | pays-de-la-loire | normandie, pays-de-la-loire |
| 0287 | Fresnay-sur-Sarthe | pays-de-la-loire | normandie, pays-de-la-loire |
| 0288 | Mamers | pays-de-la-loire | normandie, pays-de-la-loire |
| 0289 | Nogent-le-Rotrou | centre-val-de-loire | centre-val-de-loire, normandie |
| 0292 | Méréville | ile-de-france | centre-val-de-loire, ile-de-france |
| 0293 | Malesherbes | ile-de-france | centre-val-de-loire, ile-de-france |
| 0295 | Montereau-Fault-Yonne | ile-de-france | bourgogne-franche-comte, ile-de-france |
| 0296 | Sergines | ile-de-france | bourgogne-franche-comte, grand-est, ile-de-france |
| 0297 | Estissac | grand-est | bourgogne-franche-comte, grand-est |
| 0309 | Douarnenez | bourgogne-franche-comte | bretagne |
| 0310 | Châteaulin | bourgogne-franche-comte | bretagne |
| 0311 | Gourin | bourgogne-franche-comte | bretagne |
| 0312 | Rostrenen | bourgogne-franche-comte | bretagne |
| 0313 | Pontivy | bourgogne-franche-comte | bretagne |
| 0314 | Loudéac | bourgogne-franche-comte | bretagne |
| 0315 | Saint-Méen-le-Grand | bourgogne-franche-comte | bretagne |
| 0316 | Montfort-sur-Meu | bourgogne-franche-comte | bretagne |
| 0317 | Rennes | pays-de-la-loire | bretagne |
| 0318 | Vitré | pays-de-la-loire | bretagne |
| 0319 | Laval | pays-de-la-loire | bretagne, pays-de-la-loire |
| 0323 | La Ferté-Bernard | centre-val-de-loire | pays-de-la-loire |
| 0324 | Authon-du-Perche | centre-val-de-loire | centre-val-de-loire, normandie, pays-de-la-loire |
| 0327 | Neuville-aux-Bois | ile-de-france | centre-val-de-loire |
| 0328 | Pithiviers | ile-de-france | centre-val-de-loire, ile-de-france |
| 0329 | Château-Landon | ile-de-france | centre-val-de-loire, ile-de-france |
| 0330 | Chéroy | ile-de-france | bourgogne-franche-comte, centre-val-de-loire, ile-de-france |
| 0331 | Sens | ile-de-france | bourgogne-franche-comte |
| 0332 | Aix-en-Othe | grand-est | bourgogne-franche-comte, grand-est |
| 0344 | Pointe du Raz | bourgogne-franche-comte | bretagne |
| 0345 | Pont-Croix | bourgogne-franche-comte | bretagne |
| 0346 | Quimper | bourgogne-franche-comte | bretagne |
| 0347 | Rosporden | bourgogne-franche-comte | bretagne |
| 0348 | Plouay | bourgogne-franche-comte | bretagne |
| 0349 | Bubry | bourgogne-franche-comte | bretagne |
| 0350 | Josselin | bourgogne-franche-comte | bretagne |
| 0351 | Ploërmel | bourgogne-franche-comte | bretagne |
| 0352 | Guer | bourgogne-franche-comte | bretagne |
| 0353 | Janzé | pays-de-la-loire | bretagne |
| 0354 | La Guerche-de-Bretagne | pays-de-la-loire | bretagne, pays-de-la-loire |
| 0355 | Cossé-le-Vivien | pays-de-la-loire | bretagne, pays-de-la-loire |
| 0359 | Bouloire | centre-val-de-loire | pays-de-la-loire |
| 0360 | Saint-Calais | centre-val-de-loire | centre-val-de-loire, pays-de-la-loire |
| 0366 | Courtenay | centre-val-de-loire | bourgogne-franche-comte, centre-val-de-loire |
| 0368 | Saint-Florentin | bourgogne-franche-comte | bourgogne-franche-comte, grand-est |
| 0369 | Chaource | bourgogne-franche-comte | bourgogne-franche-comte, grand-est |
| 0370 | Les Riceys | bourgogne-franche-comte | bourgogne-franche-comte, grand-est |
| 0371 | Châteauvillain | grand-est | bourgogne-franche-comte, grand-est |
| 0374 | Monthureux-sur-Saône | grand-est | bourgogne-franche-comte, grand-est |
| 0375 | Plombières-les-Bains | grand-est | bourgogne-franche-comte, grand-est |
| 0376 | Remiremont | grand-est | bourgogne-franche-comte, grand-est |
| 0381 | Pont-l'Abbé – Pointe de Penmarc'h | bourgogne-franche-comte | bretagne |
| 0382 | Concarneau | bourgogne-franche-comte | bretagne |
| 0383 | Lorient | bourgogne-franche-comte | bretagne |
| 0384 | Baud | bourgogne-franche-comte | bretagne |
| 0385 | Elven | bourgogne-franche-comte | bretagne |
| 0386 | Malestroit | bourgogne-franche-comte | bretagne |
| 0387 | Pipriac | bourgogne-franche-comte | bretagne |
| 0388 | Bain-de-Bretagne | pays-de-la-loire | bretagne, pays-de-la-loire |
| 0389 | Châteaubriant | pays-de-la-loire | bretagne, pays-de-la-loire |
| 0394 | La Chartre-sur-le-Loir | centre-val-de-loire | centre-val-de-loire, pays-de-la-loire |
| 0395 | Vendôme | centre-val-de-loire | centre-val-de-loire, pays-de-la-loire |
| 0400 | Châtillon-Coligny | centre-val-de-loire | bourgogne-franche-comte, centre-val-de-loire |
| 0401 | Bléneau | centre-val-de-loire | bourgogne-franche-comte, centre-val-de-loire |
| 0406 | Recey-sur-Ource | bourgogne-franche-comte | bourgogne-franche-comte, grand-est |
| 0408 | Fayl-Billot | grand-est | bourgogne-franche-comte, grand-est |
| 0409 | Jussey | grand-est | bourgogne-franche-comte, grand-est |
| 0410 | Luxeuil-les-Bains | grand-est | bourgogne-franche-comte |
| 0411 | Giromagny | grand-est | bourgogne-franche-comte, grand-est |
| 0412 | Thann | grand-est | bourgogne-franche-comte, grand-est |
| 0415 | Île de Groix | bourgogne-franche-comte | bretagne |
| 0416 | Auray-Quiberon | bourgogne-franche-comte | bretagne |
| 0417 | Vannes | bourgogne-franche-comte | bretagne |
| 0418 | Questembert | bourgogne-franche-comte | bretagne |
| 0419 | Redon | pays-de-la-loire | bretagne, pays-de-la-loire |
| 0425 | Le Lude | pays-de-la-loire | centre-val-de-loire, pays-de-la-loire |
| 0426 | Château-du-Loir | centre-val-de-loire | centre-val-de-loire, pays-de-la-loire |
| 0433 | Saint-Fargeau | centre-val-de-loire | bourgogne-franche-comte, centre-val-de-loire |
| 0439 | Is-sur-Tille | bourgogne-franche-comte | bourgogne-franche-comte, grand-est |
| 0440 | Champlitte | bourgogne-franche-comte | bourgogne-franche-comte, grand-est |
| 0442 | Vesoul | grand-est | bourgogne-franche-comte |
| 0443 | Lure | grand-est | bourgogne-franche-comte |
| 0444 | Belfort | grand-est | bourgogne-franche-comte, grand-est |
| 0449 | La Roche-Bernard | absente | bretagne, pays-de-la-loire |
| 0456 | Noyant | pays-de-la-loire | centre-val-de-loire, pays-de-la-loire |
| 0464 | Cosne-sur-Loire | centre-val-de-loire | bourgogne-franche-comte, centre-val-de-loire |
| 0474 | Montbéliard | grand-est | bourgogne-franche-comte |
| 0475 | Delle | grand-est | bourgogne-franche-comte, grand-est |
| 0477 | Belle-Île-en-Mer – Îles Houat et Hoëdic | bourgogne-franche-comte | bretagne |
| 0479 | Saint-Nazaire | bourgogne-franche-comte | pays-de-la-loire |
| 0486 | Chinon | pays-de-la-loire | centre-val-de-loire, pays-de-la-loire |
| 0494 | La Charité | centre-val-de-loire | bourgogne-franche-comte, centre-val-de-loire |
| 0510 | Cholet | pays-de-la-loire | nouvelle-aquitaine, pays-de-la-loire |
| 0511 | Vihiers | pays-de-la-loire | nouvelle-aquitaine, pays-de-la-loire |
| 0512 | Montreuil-Bellay | pays-de-la-loire | nouvelle-aquitaine, pays-de-la-loire |
| 0513 | Loudun | pays-de-la-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0514 | Sainte-Maure-de-Touraine | centre-val-de-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0521 | Nevers | centre-val-de-loire | bourgogne-franche-comte, centre-val-de-loire |
| 0537 | Les Herbiers | pays-de-la-loire | nouvelle-aquitaine, pays-de-la-loire |
| 0538 | Bressuire | pays-de-la-loire | nouvelle-aquitaine |
| 0539 | Thouars | pays-de-la-loire | nouvelle-aquitaine |
| 0540 | Lencloître | pays-de-la-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0541 | Châtellerault | centre-val-de-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0542 | Preuilly | centre-val-de-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0548 | Sancoins | centre-val-de-loire | bourgogne-franche-comte, centre-val-de-loire |
| 0564 | Moncoutant | pays-de-la-loire | nouvelle-aquitaine, pays-de-la-loire |
| 0565 | Parthenay | pays-de-la-loire | nouvelle-aquitaine |
| 0566 | Mirebeau-en-Poitou | pays-de-la-loire | nouvelle-aquitaine |
| 0567 | Vouneuil-sur-Vienne | centre-val-de-loire | nouvelle-aquitaine |
| 0568 | Le Blanc | centre-val-de-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0573 | Charenton-du-Cher | centre-val-de-loire | auvergne-rhone-alpes, centre-val-de-loire |
| 0574 | Lurcy-Lévis | centre-val-de-loire | auvergne-rhone-alpes, bourgogne-franche-comte, centre-val-de-loire |
| 0575 | Dornes | bourgogne-franche-comte | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0576 | Bourbon-Lancy | bourgogne-franche-comte | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0584 | Les Sables-d'Olonne – Longeville | absente | pays-de-la-loire |
| 0587 | Coulonges-sur-l'Autize | pays-de-la-loire | nouvelle-aquitaine, pays-de-la-loire |
| 0588 | Mazières-en-Gâtine | pays-de-la-loire | nouvelle-aquitaine |
| 0589 | Poitiers | pays-de-la-loire | nouvelle-aquitaine |
| 0590 | Chauvigny | centre-val-de-loire | nouvelle-aquitaine |
| 0591 | La Trimouille | centre-val-de-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0592 | Bélâbre | centre-val-de-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0595 | Châteaumeillant | centre-val-de-loire | auvergne-rhone-alpes, centre-val-de-loire |
| 0596 | Hérisson | centre-val-de-loire | auvergne-rhone-alpes, centre-val-de-loire |
| 0599 | Dompierre-sur-Besbre | auvergne-rhone-alpes | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0600 | Paray-le-Monial | bourgogne-franche-comte | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0602 | Tournus | bourgogne-franche-comte | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0603 | Montpont-en-Bresse | bourgogne-franche-comte | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0608 | L'Aiguillon-sur-Mer | pays-de-la-loire | nouvelle-aquitaine, pays-de-la-loire |
| 0609 | Marans | pays-de-la-loire | nouvelle-aquitaine, pays-de-la-loire |
| 0610 | Niort | pays-de-la-loire | nouvelle-aquitaine, pays-de-la-loire |
| 0611 | Saint-Maixent-l'École | pays-de-la-loire | nouvelle-aquitaine |
| 0612 | Lusignan | pays-de-la-loire | nouvelle-aquitaine |
| 0613 | Gençay | centre-val-de-loire | nouvelle-aquitaine |
| 0614 | Montmorillon | centre-val-de-loire | nouvelle-aquitaine |
| 0615 | Saint-Sulpice-les-Feuilles | centre-val-de-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0616 | Dun-le-Palestel | centre-val-de-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0617 | Aigurande | centre-val-de-loire | centre-val-de-loire, nouvelle-aquitaine |
| 0618 | Boussac | centre-val-de-loire | auvergne-rhone-alpes, centre-val-de-loire, nouvelle-aquitaine |
| 0619 | Montluçon | centre-val-de-loire | auvergne-rhone-alpes |
| 0622 | Le Donjon | auvergne-rhone-alpes | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0623 | Charolles | auvergne-rhone-alpes | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0624 | Cluny | auvergne-rhone-alpes | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0625 | Mâcon | bourgogne-franche-comte | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0626 | Saint-Amour | bourgogne-franche-comte | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0627 | Moirans-en-Montagne | bourgogne-franche-comte | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0628 | Saint-Claude | bourgogne-franche-comte | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0629 | Douvaine | bourgogne-franche-comte | auvergne-rhone-alpes |
| 0630 | Thonon-Châtel | bourgogne-franche-comte | auvergne-rhone-alpes |
| 0643 | Évaux-les-Bains | auvergne-rhone-alpes | nouvelle-aquitaine |
| 0644 | Montaigut-en-Combraille | auvergne-rhone-alpes | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0647 | Lapalisse | auvergne-rhone-alpes | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0648 | Charlieu | auvergne-rhone-alpes | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0649 | Beaujeu | auvergne-rhone-alpes | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0650 | Belleville | auvergne-rhone-alpes | auvergne-rhone-alpes, bourgogne-franche-comte |
| 0652 | Nantua | bourgogne-franche-comte | auvergne-rhone-alpes |
| 0653 | Saint-Julien-en-Genevois | bourgogne-franche-comte | auvergne-rhone-alpes |
| 0654 | Annemasse | bourgogne-franche-comte | auvergne-rhone-alpes |
| 0655 | Samoëns – Pas-de-Morgins | bourgogne-franche-comte | auvergne-rhone-alpes |
| 0667 | Aubusson | auvergne-rhone-alpes | nouvelle-aquitaine |
| 0668 | Saint-Gervais-d'Auvergne | auvergne-rhone-alpes | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0691 | Felletin | nouvelle-aquitaine | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0715 | Ussel | nouvelle-aquitaine | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0739 | Bort-les-Orgues | nouvelle-aquitaine | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0763 | Mauriac | nouvelle-aquitaine | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0785 | Brive-la-Gaillarde | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0786 | Argentat | nouvelle-aquitaine | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0787 | Pleaux | nouvelle-aquitaine | auvergne-rhone-alpes, nouvelle-aquitaine |
| 0788 | Murat | nouvelle-aquitaine | auvergne-rhone-alpes |
| 0798 | La Grave | provence-alpes-cote-dazur | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0799 | Névache – Bardonecchia – Modane | auvergne-rhone-alpes | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0808 | Sarlat-la-Canéda | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0809 | Souillac | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0810 | Saint-Céré | nouvelle-aquitaine | auvergne-rhone-alpes, nouvelle-aquitaine, occitanie |
| 0811 | Aurillac | nouvelle-aquitaine | auvergne-rhone-alpes |
| 0812 | Vic-sur-Cère | nouvelle-aquitaine | auvergne-rhone-alpes, occitanie |
| 0813 | Chaudes-Aigues | nouvelle-aquitaine | auvergne-rhone-alpes, occitanie |
| 0814 | Saugues | auvergne-rhone-alpes | auvergne-rhone-alpes, occitanie |
| 0815 | Cayres | auvergne-rhone-alpes | auvergne-rhone-alpes, occitanie |
| 0821 | La Mure | auvergne-rhone-alpes | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0822 | Saint-Christophe-en-Oisans | auvergne-rhone-alpes | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0832 | Gourdon | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0833 | Gramat | nouvelle-aquitaine | occitanie |
| 0834 | Lacapelle-Marival | nouvelle-aquitaine | auvergne-rhone-alpes, occitanie |
| 0835 | Maurs | nouvelle-aquitaine | auvergne-rhone-alpes, occitanie |
| 0836 | Entraygues-sur-Truyère | nouvelle-aquitaine | auvergne-rhone-alpes, occitanie |
| 0837 | Nasbinals | nouvelle-aquitaine | auvergne-rhone-alpes, occitanie |
| 0838 | Saint-Chély-d'Apcher | auvergne-rhone-alpes | occitanie |
| 0839 | Langogne | auvergne-rhone-alpes | auvergne-rhone-alpes, occitanie |
| 0844 | Mens | auvergne-rhone-alpes | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0845 | Saint-Bonnet | provence-alpes-cote-dazur | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0855 | Fumel | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0856 | Puy-l'Évêque | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0857 | Saint-Géry | nouvelle-aquitaine | occitanie |
| 0858 | Figeac | nouvelle-aquitaine | occitanie |
| 0859 | Decazeville | nouvelle-aquitaine | occitanie |
| 0860 | Espalion | nouvelle-aquitaine | occitanie |
| 0861 | Saint-Geniez-d'Olt | nouvelle-aquitaine | occitanie |
| 0862 | Mende | auvergne-rhone-alpes | occitanie |
| 0863 | Le Bleymard | auvergne-rhone-alpes | auvergne-rhone-alpes, occitanie |
| 0864 | Largentière | auvergne-rhone-alpes | auvergne-rhone-alpes, occitanie |
| 0868 | Luc-en-Diois | auvergne-rhone-alpes | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0879 | Penne-d'Agenais | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0880 | Montcuq | nouvelle-aquitaine | occitanie |
| 0881 | Cahors | nouvelle-aquitaine | occitanie |
| 0882 | Villefranche-de-Rouergue | nouvelle-aquitaine | occitanie |
| 0883 | Rieupeyroux | nouvelle-aquitaine | occitanie |
| 0884 | Rodez | nouvelle-aquitaine | occitanie |
| 0885 | Séverac-le-Château | nouvelle-aquitaine | occitanie |
| 0886 | Florac | nouvelle-aquitaine | occitanie |
| 0887 | Génolhac | nouvelle-aquitaine | occitanie |
| 0888 | Bessèges | nouvelle-aquitaine | auvergne-rhone-alpes, occitanie |
| 0889 | Bourg-Saint-Andéol | auvergne-rhone-alpes | auvergne-rhone-alpes, occitanie, provence-alpes-cote-dazur |
| 0890 | Valréas | provence-alpes-cote-dazur | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0891 | Nyons | auvergne-rhone-alpes | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0892 | Serres | provence-alpes-cote-dazur | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0903 | Valence-d'Agen | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0904 | Moissac | nouvelle-aquitaine | occitanie |
| 0905 | Caussade | nouvelle-aquitaine | occitanie |
| 0906 | Najac | nouvelle-aquitaine | occitanie |
| 0907 | Naucelle | nouvelle-aquitaine | occitanie |
| 0908 | Salles-Curan | nouvelle-aquitaine | occitanie |
| 0909 | Saint-Beauzély | nouvelle-aquitaine | occitanie |
| 0910 | Meyrueis | nouvelle-aquitaine | occitanie |
| 0911 | Saint-André-de-Valborgne | nouvelle-aquitaine | occitanie |
| 0912 | Alès | nouvelle-aquitaine | occitanie |
| 0913 | Pont-Saint-Esprit | nouvelle-aquitaine | occitanie, provence-alpes-cote-dazur |
| 0914 | Orange | provence-alpes-cote-dazur | auvergne-rhone-alpes, occitanie, provence-alpes-cote-dazur |
| 0915 | Vaison-la-Romaine | provence-alpes-cote-dazur | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0916 | Séderon | provence-alpes-cote-dazur | auvergne-rhone-alpes, provence-alpes-cote-dazur |
| 0926 | Cazaubon | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0927 | Montréal-du-Gers | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0928 | Condom | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0929 | Saint-Nicolas-de-la-Grave | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0930 | Montauban | nouvelle-aquitaine | occitanie |
| 0931 | Nègrepelisse | nouvelle-aquitaine | occitanie |
| 0932 | Albi | nouvelle-aquitaine | occitanie |
| 0933 | Carmaux | nouvelle-aquitaine | occitanie |
| 0934 | Réquista | nouvelle-aquitaine | occitanie |
| 0935 | Millau | nouvelle-aquitaine | occitanie |
| 0936 | Nant | nouvelle-aquitaine | occitanie |
| 0937 | Le Vigan | nouvelle-aquitaine | occitanie |
| 0938 | Anduze | nouvelle-aquitaine | occitanie |
| 0939 | Uzès | nouvelle-aquitaine | occitanie |
| 0940 | Avignon | provence-alpes-cote-dazur | occitanie, provence-alpes-cote-dazur |
| 0948 | Vieve-Tende | absente | provence-alpes-cote-dazur |
| 0952 | Nogaro | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0953 | Eauze | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0954 | Fleurance | nouvelle-aquitaine | occitanie |
| 0955 | Beaumont-de-Lomagne | nouvelle-aquitaine | occitanie |
| 0956 | Grenade-sur-Garonne | nouvelle-aquitaine | occitanie |
| 0957 | Villemur-sur-Tarn | nouvelle-aquitaine | occitanie |
| 0958 | Gaillac | nouvelle-aquitaine | occitanie |
| 0959 | Réalmont | nouvelle-aquitaine | occitanie |
| 0960 | Saint-Sernin-sur-Rance | nouvelle-aquitaine | occitanie |
| 0961 | Camarès | nouvelle-aquitaine | occitanie |
| 0962 | Le Caylar | nouvelle-aquitaine | occitanie |
| 0963 | Saint-Martin-de-Londres | nouvelle-aquitaine | occitanie |
| 0964 | Sommières | nouvelle-aquitaine | occitanie |
| 0965 | Nîmes | nouvelle-aquitaine | occitanie, provence-alpes-cote-dazur |
| 0966 | Châteaurenard | provence-alpes-cote-dazur | occitanie, provence-alpes-cote-dazur |
| 0979 | Aire-sur-l'Adour | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 0980 | Plaisance | nouvelle-aquitaine | occitanie |
| 0981 | Auch | nouvelle-aquitaine | occitanie |
| 0982 | Gimont | nouvelle-aquitaine | occitanie |
| 0983 | Toulouse-Ouest | nouvelle-aquitaine | occitanie |
| 0984 | Toulouse-Est | nouvelle-aquitaine | occitanie |
| 0985 | Lavaur | nouvelle-aquitaine | occitanie |
| 0986 | Castres | nouvelle-aquitaine | occitanie |
| 0987 | Lacaune | nouvelle-aquitaine | occitanie |
| 0988 | Bédarieux | nouvelle-aquitaine | occitanie |
| 0989 | Lodève | nouvelle-aquitaine | occitanie |
| 0990 | Montpellier | nouvelle-aquitaine | occitanie |
| 0991 | Lunel | nouvelle-aquitaine | occitanie |
| 0992 | Arles | provence-alpes-cote-dazur | occitanie, provence-alpes-cote-dazur |
| 1005 | Lembeye | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 1006 | Vic-en-Bigorre | nouvelle-aquitaine | occitanie |
| 1007 | Mirande | nouvelle-aquitaine | occitanie |
| 1008 | Lombez | nouvelle-aquitaine | occitanie |
| 1009 | Muret | nouvelle-aquitaine | occitanie |
| 1010 | Villefranche-de-Lauragais | nouvelle-aquitaine | occitanie |
| 1011 | Revel | nouvelle-aquitaine | occitanie |
| 1012 | Mazamet | nouvelle-aquitaine | occitanie |
| 1013 | Saint-Pons | nouvelle-aquitaine | occitanie |
| 1014 | Saint-Chinian | nouvelle-aquitaine | occitanie |
| 1015 | Pézenas | nouvelle-aquitaine | occitanie |
| 1016 | Sète | nouvelle-aquitaine | occitanie |
| 1017 | Le Grau-du-Roi | nouvelle-aquitaine | occitanie, provence-alpes-cote-dazur |
| 1018 | Saintes-Maries-de-la-Mer | provence-alpes-cote-dazur | occitanie, provence-alpes-cote-dazur |
| 1020 | Martigues | absente | provence-alpes-cote-dazur |
| 1024 | Fréjus-Cannes | absente | provence-alpes-cote-dazur |
| 1029 | Pau | absente | nouvelle-aquitaine |
| 1030 | Morlaas | absente | nouvelle-aquitaine, occitanie |
| 1031 | Tarbes | absente | nouvelle-aquitaine, occitanie |
| 1032 | Boulogne-sur-Gesse | absente | occitanie |
| 1033 | Le Fousseret | absente | occitanie |
| 1034 | Cazères | nouvelle-aquitaine | occitanie |
| 1035 | Saverdun | nouvelle-aquitaine | occitanie |
| 1036 | Castelnaudary | absente | occitanie |
| 1037 | Carcassonne | absente | occitanie |
| 1038 | Lézignan-Corbières | absente | occitanie |
| 1039 | Béziers | nouvelle-aquitaine | occitanie |
| 1040 | Agde | nouvelle-aquitaine | occitanie |
| 1044 | Aubagne-Marseille | absente | provence-alpes-cote-dazur |
| 1049 | Saint-Jean-Pied-de-Port | absente | nouvelle-aquitaine |
| 1050 | Tardets-Sorholus | absente | nouvelle-aquitaine |
| 1051 | Oloron-Sainte-Marie | absente | nouvelle-aquitaine |
| 1052 | Lourdes | absente | nouvelle-aquitaine, occitanie |
| 1053 | Bagnères-de-Bigorre | absente | occitanie |
| 1054 | Montréjeau | absente | occitanie |
| 1055 | Saint-Gaudens | absente | occitanie |
| 1056 | Le Mas-d'Azil | absente | occitanie |
| 1057 | Pamiers | absente | occitanie |
| 1058 | Mirepoix | absente | occitanie |
| 1059 | Limoux | absente | occitanie |
| 1060 | Capendu | absente | occitanie |
| 1061 | Narbonne | nouvelle-aquitaine | occitanie |
| 1063 | La Ciotat | absente | provence-alpes-cote-dazur |
| 1064 | Toulon | absente | provence-alpes-cote-dazur |
| 1065 | Hyères-Porquerolles | absente | provence-alpes-cote-dazur |
| 1070 | Argelès-Gazost | nouvelle-aquitaine | nouvelle-aquitaine, occitanie |
| 1071 | Campan | nouvelle-aquitaine | occitanie |
| 1072 | Arreau | nouvelle-aquitaine | occitanie |
| 1073 | Aspet | nouvelle-aquitaine | occitanie |
| 1074 | Saint-Girons | nouvelle-aquitaine | occitanie |
| 1075 | Foix | nouvelle-aquitaine | occitanie |
| 1076 | Lavelanet | absente | occitanie |
| 1077 | Quillan | absente | occitanie |
| 1078 | Tuchan | absente | occitanie |
| 1079 | Leucate | nouvelle-aquitaine | occitanie |
| 1082 | Gavarnie | absente | occitanie |
| 1083 | Vielle-Aure | absente | occitanie |
| 1084 | Bagnères-de-Luchon | absente | occitanie |
| 1085 | Pic de Maubermé | absente | occitanie |
| 1086 | Aulus-les-Bains | absente | occitanie |
| 1087 | Vicdessos | absente | occitanie |
| 1088 | Ax-les-Thermes | nouvelle-aquitaine | occitanie |
| 1089 | Saint-Paul-de-Fenouillet | nouvelle-aquitaine | occitanie |
| 1090 | Rivesaltes | absente | occitanie |
| 1091 | Perpignan | absente | occitanie |
| 1093 | Fontargente | absente | occitanie |
| 1094 | Mont-Louis | absente | occitanie |
| 1095 | Prades | absente | occitanie |
| 1096 | Céret | absente | occitanie |
| 1097 | Argelès-sur-Mer – Cerbère | absente | occitanie |
| 1098 | Saillagouse | absente | occitanie |
| 1099 | Prats-de-Mollo | nouvelle-aquitaine | occitanie |
| 1100 | Arles-sur-Tech | nouvelle-aquitaine | occitanie |
| 1102 | Luri | absente | corse |
| 1103 | Saint-Florent | centre-val-de-loire | corse |
| 1104 | Bastia | absente | corse |
| 1105 | Calvi | absente | corse |
| 1106 | Santo-Pietro-di-Tenda | absente | corse |
| 1107 | Vescovato | absente | corse |
| 1109 | Galéria-Osani | absente | corse |
| 1110 | Corte | centre-val-de-loire | corse |
| 1111 | Cervione | absente | corse |
| 1113 | Vico | absente | corse |
| 1114 | Venaco | absente | corse |
| 1115 | Pietra-di-Verde | absente | corse |
| 1117 | Sarrola-Carcopino | centre-val-de-loire | corse |
| 1118 | Bastelica | centre-val-de-loire | corse |
| 1119 | Ghisonaccia | centre-val-de-loire | corse |
| 1120 | Ajaccio | centre-val-de-loire | corse |
| 1121 | Zicavo | centre-val-de-loire | corse |
| 1123 | Sartène | absente | corse |
| 1124 | Porto-Vecchio | absente | corse |
| 1126 | Roccapina | absente | corse |
| 1127 | Sotta – Bonifacio – Santa-Teresa-di-Gallura | absente | corse |

## Noms tronqués conservés

| Feuille | Nom | Nom BRGM |
| --- | --- | --- |
| 0060 | Neufchâtel | NEUFCHATEL |
| 0103 | Clermont | CLERMONT |
| 0184 | Lagny | LAGNY |
| 0494 | La Charité | LA CHARITE |
| 0674 | Villefranche | VILLEFRANCHE |
| 0791 | Le Puy | LE PUY |
