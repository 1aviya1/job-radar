// ===== Companies (Center + Sharon) =====
// 172 curated + 471 from the techmap.io open dataset (github.com/mluggy/techmap), generated 2026-11-29.
// + VC portfolio companies (Pitango, Cyberstarts, Team8, Glilot, YL, Vertex, Qumra, StageOne), collected 2026-11-29.
// Users can add more from the page (stored in KV). Format: "Name|careers URL|optional source hint"
// Hints: gh:<slug> Greenhouse · lv:/lveu:<slug> Lever · ab:<slug> Ashby · sr:<id> SmartRecruiters · cm:<slug>/<UID> Comeet
//        cma:<uid>/<token> Comeet API · bz:<slug> Breezy · wd:<host>/<tenant>/<site> Workday · amz Amazon · ef:<host>/<domain> Eightfold
//        oc:<host>/<site> Oracle HCM (e.g. oc:jobs.akamai.com/CX_1)
const COMPANIES_TXT = `
Wix|https://careers.wix.com|sr:Wix2
monday.com|https://monday.com/careers|ab:monday.com
Check Point|https://careers.checkpoint.com|
CyberArk|https://careers.cyberark.com|sr:Cyberark1
Fiverr|https://www.fiverr.com/jobs|cm:fiverr/60.002
Payoneer|https://www.payoneer.com/careers/|gh:payoneer
Taboola|https://www.taboola.com/careers|gh:taboola
Outbrain|https://www.outbrain.com/careers/|gh:outbraininc
Similarweb|https://www.similarweb.com/corp/careers/|gh:similarweb
JFrog|https://join.jfrog.com/|gh:jfrog
Riskified|https://www.riskified.com/careers/|gh:riskified
Melio|https://meliopayments.com/careers/|gh:melio
Tipalti|https://tipalti.com/careers/|gh:tipaltisolutions
Rapyd|https://www.rapyd.net/company/careers/|cm:rapyd/73.00E
Lemonade|https://makers.lemonade.com/|gh:lemonade
HiBob|https://www.hibob.com/careers/|hb:hibob-fa0ad69d0cb34a
Papaya Global|https://www.papayaglobal.com/careers/|
Wiz|https://www.wiz.io/careers|gh:wizinc
Cato Networks|https://www.catonetworks.com/careers/|
Armis|https://www.armis.com/careers/|gh:armissecurity
Axonius|https://www.axonius.com/company/careers|gh:axonius
Island|https://www.island.io/careers|cm:island/09.00A
Cyera|https://www.cyera.com/careers|
Orca Security|https://orca.security/about/careers/|
Pagaya|https://pagaya.com/careers/|gh:pagaya
Lusha|https://www.lusha.com/careers/|cm:lusha/73.00B
Gong|https://www.gong.io/careers/|gh:gongio
AppsFlyer|https://careers.appsflyer.com/|
Playtika|https://www.playtika.com/careers/|gh:playtikaltd
SentinelOne|https://www.sentinelone.com/jobs/|gh:sentinellabs
Snyk|https://snyk.io/careers/|
Navan|https://navan.com/careers|gh:TripActions
NICE|https://www.nice.com/careers|
Amdocs|https://jobs.amdocs.com|ef:jobs.amdocs.com/amdocs.com
Sapiens|https://sapiens.com/careers/|
Varonis|https://careers.varonis.com/|jv:varonis
Imperva (Thales)|https://www.imperva.com/careers/|
Forter|https://www.forter.com/careers/|gh:forter
Yotpo|https://www.yotpo.com/careers/|gh:yotpo
Via|https://ridewithvia.com/careers|gh:via
Gett|https://gett.com/careers/|cm:gett/A0.002
Nayax|https://www.nayax.com/careers/|
Global-e|https://www.global-e.com/careers/|cm:global-e/62.002
Kaltura|https://corp.kaltura.com/company/careers/|cm:kaltura/E2.00D
Sisense|https://www.sisense.com/careers/|gh:sisense
Optimove|https://www.optimove.com/careers|gh:optimove
WalkMe|https://www.walkme.com/careers/|lv:walkme
Tufin|https://www.tufin.com/careers|cm:tufin/A1.00B
Radware|https://www.radware.com/careers/|
AudioCodes|https://www.audiocodes.com/careers|
Ceragon|https://www.ceragon.com/careers|
Gilat|https://www.gilat.com/careers/|
Allot|https://www.allot.com/careers/|
Cellebrite|https://cellebrite.com/en/careers/|cm:Cellebrite/C3.00F
Verint|https://www.verint.com/careers/|wd:verint.wd1.myworkdayjobs.com/verint/verintcareers
Cognyte|https://www.cognyte.com/careers/|cm:cognyte/F2.009
Nova|https://www.novami.com/careers/|
Kornit Digital|https://www.kornit.com/careers/|
Stratasys|https://www.stratasys.com/en/careers/|
Valens|https://www.valens.com/careers/|
Hailo|https://hailo.ai/company-overview/careers/|
NextSilicon|https://www.nextsilicon.com/careers|
Pentera|https://pentera.io/careers/|cm:pentera/C5.00D
Transmit Security|https://transmitsecurity.com/careers|gh:transmitsecurity
Aqua Security|https://www.aquasec.com/about-us/careers/|cm:aquasec/91.001
Claroty|https://claroty.com/careers|cm:Claroty/F2.004
Upwind|https://www.upwind.io/careers|cma:49.004/94440DC0944094401BCC12882510
XM Cyber|https://xmcyber.com/careers/|
Torq|https://torq.io/careers/|gh:torq
Silverfort|https://www.silverfort.com/careers/|cm:silverfort/54.007
Salt Security|https://salt.security/careers|
Coralogix|https://coralogix.com/careers/|cm:coralogix/06.004
Komodor|https://komodor.com/careers/|
Port|https://www.getport.io/careers|
Zesty|https://zesty.co/careers/|
env0|https://www.env0.com/careers|
Firebolt|https://www.firebolt.io/careers|
Pecan AI|https://www.pecan.ai/careers/|
Hunters|https://www.hunters.security/careers|
Apiiro|https://apiiro.com/careers/|
Oligo Security|https://www.oligo.security/careers|
Sygnia|https://www.sygnia.co/careers/|cma:78.00A/87A32DC3B5687A196E2A6210F43B5610F43B56
Cymulate|https://cymulate.com/careers/|
Guardio|https://guard.io/careers|cm:guardio/57.000
Tabnine|https://www.tabnine.com/careers|
AI21 Labs|https://www.ai21.com/careers|
Elementor|https://elementor.com/careers/|cma:A3.00F/3AF126BB0D161A3AF161A00B0D126B
Bringg|https://www.bringg.com/careers/|
Fireblocks|https://www.fireblocks.com/careers/|gh:fireblocks
StarkWare|https://starkware.co/careers/|
eToro|https://www.etoro.com/about/careers/|cm:etoro/41.009
Next Insurance|https://www.nextinsurance.com/careers/|gh:nextinsurance66
Bluevine|https://www.bluevine.com/careers|gh:bluevine
Earnix|https://earnix.com/careers/|
Redis|https://redis.io/careers/|
Dynamic Yield (Mastercard)|https://careers.mastercard.com|wd:mastercard.wd1.myworkdayjobs.com/mastercard/CorporateCareers
Optibus|https://www.optibus.com/careers/|cm:optibus/D1.00C
Tomorrow.io|https://www.tomorrow.io/careers/|gh:tomorrow
Arbe Robotics|https://arberobotics.com/careers/|
Innoviz|https://innoviz.tech/careers|cm:innoviz/52.004
Foretellix|https://www.foretellix.com/careers/|
Cognata|https://www.cognata.com/careers/|
Vayyar|https://vayyar.com/careers/|
SolarEdge|https://www.solaredge.com/en/careers|cm:SolarEdge/71.00A
Unity (ironSource)|https://careers.unity.com|gh:unity3d
Moon Active|https://www.moonactive.com/careers|cm:moonactive/A2.00C
Plarium|https://company.plarium.com/en/careers/|
SuperPlay|https://www.superplay.co/careers|
Glassbox|https://www.glassbox.com/careers/|
BigID|https://bigid.com/careers/|gh:bigid
Cybereason|https://www.cybereason.com/careers|
Okta|https://www.okta.com/company/careers/|gh:okta
ZoomInfo|https://www.zoominfo.com/careers|gh:zoominfo
LivePerson|https://www.liveperson.com/company/careers/|
Verbit|https://verbit.ai/careers/|jz:verbitsoftwareltd
Zscaler|https://www.zscaler.com/careers|
CrowdStrike|https://www.crowdstrike.com/careers/|wd:crowdstrike.wd5.myworkdayjobs.com/crowdstrike/crowdstrikecareers
Palo Alto Networks|https://jobs.paloaltonetworks.com|
Akamai|https://jobs.akamai.com/en/sites/CX_1|oc:fa-extu-saasfaprod1.fa.ocs.oraclecloud.com/CX_1
NVIDIA|https://www.nvidia.com/en-us/about-nvidia/careers/|wd:nvidia.wd5.myworkdayjobs.com/nvidia/NVIDIAExternalCareerSite
Intel|https://jobs.intel.com|wd:intel.wd1.myworkdayjobs.com/intel/External
Salesforce|https://careers.salesforce.com|wd:salesforce.wd12.myworkdayjobs.com/salesforce/External_Career_Site
PayPal|https://careers.pypl.com|wd:paypal.wd1.myworkdayjobs.com/paypal/jobs
eBay|https://jobs.ebayinc.com|wd:ebay.wd5.myworkdayjobs.com/ebay/apply
Dell|https://jobs.dell.com|wd:dell.wd1.myworkdayjobs.com/dell/External
HP|https://jobs.hp.com|wd:hp.wd5.myworkdayjobs.com/hp/ExternalCareerSite
Autodesk|https://www.autodesk.com/careers|wd:autodesk.wd1.myworkdayjobs.com/autodesk/Ext
Marvell|https://www.marvell.com/company/careers.html|wd:marvell.wd1.myworkdayjobs.com/marvell/MarvellCareers
Broadcom|https://www.broadcom.com/company/careers|wd:broadcom.wd1.myworkdayjobs.com/broadcom/External_Career
Applied Materials|https://www.appliedmaterials.com/careers|wd:amat.wd1.myworkdayjobs.com/amat/External
Motorola Solutions|https://www.motorolasolutions.com/en_us/about/careers.html|wd:motorolasolutions.wd5.myworkdayjobs.com/motorolasolutions/Careers
Citi Israel|https://jobs.citi.com|wd:citi.wd5.myworkdayjobs.com/citi/2
Microsoft|https://careers.microsoft.com|ef:apply.careers.microsoft.com/microsoft.com
Amazon / AWS|https://www.amazon.jobs|amz
Western Digital / SanDisk|https://jobs.westerndigital.com|
Booking.com|https://careers.booking.com|
Riverside|https://riverside.fm/careers|cm:riverside-fm/66.009
Lightrun|https://lightrun.com/careers/|
Hippo|https://www.hippo.com/careers|
Obligo|https://www.myobligo.com/careers|
Mend.io|https://www.mend.io/careers/|
Checkmarx|https://checkmarx.com/careers/|cm:checkmarx/C0.008
Perion|https://www.perion.com/careers/|gh:perionnetworkltd
Tremor / Nexxen|https://nexxen.com/careers/|
Kenshoo / Skai|https://skai.io/careers/|cm:skai/22.00A
Taranis|https://www.taranis.com/careers/|
Deel Israel|https://jobs.ashbyhq.com/deel|ab:deel
Buildots|https://buildots.com/careers/|
Cloudinary|https://cloudinary.com/careers|gh:cloudinary
Zencity|https://zencity.io/careers/|
Wochit|https://www.wochit.com/careers/|
Personetics|https://personetics.com/careers/|
Unit21|https://www.unit21.ai/careers|
Lili|https://lili.co/careers|cm:lili/A6.009
Spot by NetApp|https://www.netapp.com/careers/|
Intuit Israel|https://jobs.intuit.com|
Rapid7 Israel|https://careers.rapid7.com|
Datarails|https://www.datarails.com/careers/|
Atera|https://www.atera.com/careers/|cm:atera/63.00B
Jit|https://www.jit.io/careers|
Cycode|https://cycode.com/careers/|cm:cycode/A8.00D
Noma Security|https://noma.security/careers/|
Zenity|https://www.zenity.io/careers|
Wilco / Unframe|https://www.unframe.ai/careers|
Lumen (Metaflow)|https://www.lumen.me/careers|
Hour One|https://hourone.ai/careers/|
D-ID|https://www.d-id.com/careers/|
Fundbox|https://fundbox.com/careers/|
Mobileye Petah Tikva|https://careers.mobileye.com|
Elbit Systems|https://elbitsystemscareer.com|
IAI - Israel Aerospace Industries|https://jobs.iai.co.il|
Matrix|https://www.matrix-ifs.co.il/careers|
Panorays|https://panorays.com/careers/|
CYE|https://cyesec.com/|lv:CYE
ONE ZERO Digital Bank|https://www.onezerobank.com/|cm:onezerobank/36.00A
Pendo|https://www.pendo.io/careers/|
ARMO|https://cyberarmor.ch/careers.html|
OpenWeb|https://www.openweb.com/careers/|
Altshare|https://altshare.com/careers|
Cheetah|https://gocheetah.com/careers/|
RedHill Biopharma|https://www.redhillbio.com/careers/overview/default.aspx|
Kela Research and Strategy|https://www.kelacyber.com/career-kela/|
ScyllaDB|https://www.scylladb.com/company/careers/|cm:scylladb/E4.006
LawGeex|https://www.lawgeex.com/company/careers/|
Microchip|https://www.microchip.com/en-us/about/careers|
Argus Cyber Security|https://argus-sec.com/company/careers/|
Cross River Technologies|https://www.crossriver.com/careers|cm:crossriver/C7.00F
Tata Consultancy Services|https://www.tcs.com/careers|
EX.CO|https://ex.co/|cm:exco/F0.005
Viber|https://www.viber.com|cm:viber/04.002
ZipRecruiter|https://www.ziprecruiter.com/post-a-job|
Meta|https://www.metacareers.com/locations/tel-aviv/|
Nerivio|https://theranica.com/careers/|
Origene Seeds|https://www.origeneseeds.com/careers|
Nucleai|https://nucleai.ai/careers/|
PlainID|https://www.plainid.com/|cm:plainid/C4.00C
Factify|https://www.factify.com/careers|
Cyberbit|https://www.cyberbit.com/|
Silentium|https://www.silentium.com/careers/|
Jifiti|https://www.jifiti.com/jobs/|cm:jifiti/47.005
Starburst Aerospace|https://www.starburst.io/careers/|
BioCatch|https://www.biocatch.com/|cm:biocatch/03.00E
Edusoft|https://edusoftlearning.com/careers/|
NTT|https://www.nttdata.com/global/en/careers|
Webiks|https://webiks.com/careers|
Autobrains|https://autobrain.com/careers|
Abbott|https://www.abbott.com/careers.html|
MASSIVit 3D Printing Technologies|https://www.massivit3d.com/|cm:massivit/39.007
Bio-Rad Laboratories|https://www.bio-rad.com/en-in/corporate/careers?ID=1004|
Placer.ai|https://www.placer.ai/|gh:placerlabs
Natural Intelligence|https://www.naturalint.com/jobs/|
Imubit|https://imubit.com/careers/|gh:imubit
Anyword|https://keywee.co/careers|
Exabeam|https://www.exabeam.com/company/careers/|
Quantum Machines|https://www.quantum-machines.co/careers/|
Vonage|https://www.vonage.com/careers/|
INFINIDAT|https://www.infinidat.com/en/careers|
Comunix|https://www.getcomunix.com/|cm:comunix/86.006
Voyantis|https://www.voyantis.ai/careers|
WorldQuant|https://www.worldquant.com/careers/|
Whaleapp|https://www.whaleapp.com/careers-creative|
Paradox|https://careers.paradox.ai/|
Toka|https://www.tokagroup.com/|cm:toka/46.00D
Stream.Security|https://www.comeet.com/jobs/streamsecurity/39.008|
DriveNets|https://www.drivenets.com/|cm:drivenets/72.006
Yahoo!|https://www.yahooinc.com/careers/|
Contrast Security Israel|https://www.contrastsecurity.com/contrast-careers|lv:contrastsecurity
Anchor|https://www.sayanchor.com|cm:anchorfintech/87.00D
Coro|https://www.coro.net/careers|cm:coro/08.00A
8fig|https://www.8fig.co/jobs/|cm:8fig/08.004
Mixtiles|https://www.mixtiles.com/|gh:mixtiles
GK8|https://www.gk8.io/careers/|cm:gk8/E8.000
Septier Communication|https://www.septier.com/careers/|
Browzwear|https://browzwear.com/careers|cm:browzwear/03.000
Schneider Electric|https://www.se.com/us/en/about-us/careers/overview.jsp|
Rail Vision|https://railvision.io/careers/|
Loox|https://loox.app/careers|
ScaleOps|https://scaleops.com/careers/|
Sharegain|https://sharegain.com/careers/|
Harness|https://www.harness.io/company/careers|
Zemingo|https://www.zemingo.com/en/careers|
Tonkean|https://www.tonkean.com/careers|
Toga Networks|https://toganetworks.com/careers/|
DoiT|https://careers.doit.com/|
Airwayz Drones|https://airwayz.co/|cm:airwayz/79.009
EViation Aircraft|https://www.eviation.com/careers/|
Engageli|https://www.engageli.com/careers|
Manpowergroup Israel Holdings|https://www.manpowergroup.com/en/careers|
Fabric|https://getfabric.com/careers/|cm:fabric/52.009
Darrow|https://www.darrow.ai/careers/|
GreenRoad Technologies|https://greenroad.com/careers/|
AposTherapy|https://www.aposhealth.com/careers/|
BigaBid|http://www.bigabid.com/careers/|
EyeClick|https://www.eyeclick.com/about-us/careers|
Palantir|https://www.palantir.com/careers/|
WaveBL|https://wavebl.com/career/|
Access Fintech|https://www.accessfintech.com/careers/|
vHive|https://www.vhive.ai/careers/|
Merck|https://jobs.merck.com/us/en|
Finastra|https://careers.finastra.com/jobs|
Infineon|https://www.infineon.com/cms/en/careers/|
Bookaway|https://www.travelier.com|cm:Bookaway/64.006
TicTuk|https://www.tictuk.com/|cm:tictuk/78.002
SICK|https://www.sick.com/us/en/company/careers-at-sick/w/careers-listings/|
ImageSat International|https://www.imagesatintl.com/careers/|
SciPlay|https://www.sciplay.com/careers|
Teva Pharmaceuticals|https://www.tevapharm.com/your-career/|
Exodigo|https://www.exodigo.com/careers|cm:exodigo/89.005
Pomvom|https://www.pomvom.com/careers|
XTEND|https://www.xtend.me/|cm:xtend/85.00A
Matific|https://www.matific.com/|cm:matific/62.000
Avgol|https://www.avgol.com/careers/|
Clariter|https://clariter.com/careers/|
Oracle|https://www.oracle.com/careers/|
CYMOTIVE Technologies|https://www.cymotive.com/join-the-team/|cm:cymotive/F1.008
Cornerstone OnDemand|https://www.cornerstoneondemand.com/careers/|
BiltOn|https://careers.bilton.tech/|
Cynet|https://www.cynet.com/careers/|cm:cynet/33.00D
Bionaut Labs|https://bionautlabs.com/careers|
PayEm|https://www.payem.co/careers|
888|https://www.evokeplc.com/careers/|
DoControl|https://www.docontrol.io/careers|
SodaStream|https://sodastream.com/|cm:sodastream/40.008
Sompo|https://www.sompo-intl.com/careers/|
Yoom|https://yoom.com/careers/|
Eitan Medical|https://eitanmedical.com/|cm:eitanmedical/C6.00F
Chargeflow|https://www.chargeflow.io/|cm:chargeflow/29.001
PeriGen|https://perigen.com/careers/|
Allied Universal Electronic Monitoring International|https://jobs.aus.com/|
Aspect Imaging|https://aspectimaging.com/about-us/careers/|
Windward|https://windward.ai/|cm:windward/31.002
Torii Labs|https://www.toriihq.com/careers|
abra|https://www.abra-it.com/career/|
Ultra Information Solutions|https://ultra.global/careers/|
Astroscale|https://astroscale.com/careers/|
Questar|https://www.questarai.com/company/careers/|
VAST Data|https://vastdata.com/careers/|cm:vastdata/43.001
Justt|https://justt.ai|cm:justt/36.001
Qlik|https://www.qlik.com/us/company/careers|
CHEQ|https://cheq.ai/careers/|
TEOCO|https://www.teoco.com/company/careers/|
Daisy|https://www.joindaisy.com/careers|cm:daisy/67.002
Resident Home|https://www.residenthome.com/careers/|
EndoSpan|https://www.endospan.com/careers|
KMS Lighthouse|https://kmslh.com/|cm:kmslh/97.008
Zero Networks|https://zeronetworks.com/|cm:zeronetworks/39.00F
Ford Motor|https://corporate.ford.com/careers.html|
ITI|https://www.iti-global.com/careers|
Cyolo|https://cyolo.io/careers|
CallApp Software|https://callapp.com/jobs|
Rad Data Communications|http://www.rad.com/company/careers|
Imprint|https://www.cycurity-imprint.com/careers|
Percepto|https://percepto.co/careers/|cm:percepto/44.000
SAP|https://jobs.sap.com/|
TytoCare|https://www.tytocare.com/careers/|
BeeHero|https://www.beehero.io/|cm:beehero/78.00E
Vishay|https://jobs.vishay.com/|
Orbit|https://orbit-cs.com/careers|
Mayple|https://www.mayple.com/career|
mPrest|https://mprest.com/mprest_careers|cm:mprest/38.005
UVeye|https://www.uveye.com/careers/|
Salto|https://www.salto.io/careers|
Kendago|https://www.kendago.com/career/|
General Motors|https://search-careers.gm.com/en/|
Vectorious Medical Technologies|https://vectoriousmedtech.com/|cm:vectoriousmedtech/68.003
AppCard|https://www.appcard.com/about-us/careers/|
Octopus Systems|https://www.octopus-app.com|lv:octopus
Cardo Systems|https://www.cardosystems.com/|cm:cardosystems/F2.003
AdMaven|http://www.ad-maven.com/careers|
Versatile|https://www.versatile.ai/careers/|
Quicklizard|https://quicklizard.com/careers/|
Novartis|https://www.novartis.com/careers|
Vi Labs|https://vi.co/careers/|
Cipia Vision|https://cipia.com/careers/|
NeoGames|https://neogames.com/careers-neogames/|cm:neogames/16.00C
Elastic Technologies Israel|https://www.elastic.co/careers|gh:elastic
SAM Seamless Network|https://securingsam.com/careers-page/|
UBQ Materials|https://www.ubqmaterials.com/careers/|
Datadog|https://careers.datadoghq.com/|gh:datadog
OpenLegacy|https://www.openlegacy.com/company/careers|
Hexagon|https://hexagon.com/company/careers|cm:hexagon/62.00E
IONIX|https://www.ionix.io/careers/|cm:ionix/08.003
Proofpoint|https://www.proofpoint.com/us/company/careers|
Qwak|https://www.qwak.com/careers|
MKS Instruments|https://www.mks.com/careers|
Compugen|https://www3.compugen.com/en-ca/careers|
Shield|https://www.shieldfc.com/about-us/careers/|
Adcore|https://www.adcore.com/careers/|
Gauzy|https://www.gauzy.com/|
Panaya|https://www.panaya.com/|cm:panaya/61.00C
Identiq|https://www.identiq.com/careers/|
Mavenir|https://www.mavenir.com/about/careers/|
Tricentis Israel|https://www.tricentis.com/company/careers|
Semperis|https://www.semperis.com/careers/|
Bagira Systems|https://www.bagirasys.com/careers/privacy-notice-for-job-candidates/|
Medtronic|https://www.medtronic.com/us-en/our-company/careers.html|
Konnecto|https://www.konnecto.com/careers|cm:konnecto/36.00C
Dataloop|https://dataloop.ai/careers/|
Forescout Technologies|https://www.forescout.com/company/careers/|
Okoora|https://okoora.com/|cm:okoora/85.00C
Wenrix|https://www.wenrix.com/home/careers|
Viz.ai|https://www.viz.ai/careers|gh:vizai
ThetaRay|https://www.thetaray.com/|cm:thetaray/72.00F
Tikal|https://tikalk.com/career/|cm:tikalk/68.00C
Sayata|https://sayata.com/careers|
Bulwarx|https://www.bulwarx.com/careers|
Finonex|https://www.finonex.com/careers/|
Tarci|https://www.tarci.io/careers/|
CrazyLabs|https://www.crazylabs.com/careers/|
Kissterra|https://kissterra.com/careers|
Fetcherr|https://www.fetcherr.io/careers|cm:fetcherr/68.006
Orca AI|https://www.orca-ai.io/careers|
TSG|https://www.tsgitsystems.com/en/careers|
Google|https://www.google.com/about/careers/applications/|
IRP Systems|https://www.irpsystems.com/careers/|
BigPanda|https://www.bigpanda.io/company/panda-way/jobs/|
NEC Corporation|https://careers.nec.com/|
ASTERRA|https://asterra.io/about/careers/|
Iguazio|https://www.iguazio.com/careers/|
365Scores|https://www.365scores.com/|cm:365scores/B3.006
Sidelines|https://sidelinesgroup.com/jobs/|
Anzu.io|https://www.anzu.io/careers|
SparkBeyond|https://www.sparkbeyond.com/careers|
Centrical|https://centrical.com/company/careers/|
Capitolis|https://capitolis.com/careers/|gh:capitolis
Grip Security|https://www.grip.security/saas-security-careers-page|
Mine|https://www.mineos.ai/careers|
Body Vision Medical|https://bodyvisionmedical.com/jobs|
Addionics|https://www.addionics.com/career|
Syqe Medical|https://syqe.com/|cm:syqe/F1.00C
SysAid|https://www.sysaid.com/company/careers|
Flash Networks|https://www.flashnetworks.com/about-us/careers|
Connatix|https://connatix.com/careers|
CyberProof|https://www.cyberproof.com/career-opportunities/|cm:cyberproof/75.00F
Corephotonics|https://corephotonics.com/careers/|
AKA FOODS|https://www.aka-food.com/|cm:aka_food/79.00D
Novidea Software|https://novidea.com/|cm:novidea/E5.00A
Moburst|https://www.moburst.com/career/|
Verix|https://verix.com/careers/|
Snap|https://careers.snap.com/jobs|
GeoEdge|https://www.geoedge.com/careers/|
ST Engineering|https://www.stengg.com/en/careers/|
Sight Diagnostics|https://sightdx.com/en-us/careers|
aiOla|https://aiola.com/careers/|
Play Perfect|https://play-perfect.com/careers|
FundGuard|https://www.fundguard.com/careers|
Eaton|https://www.eaton.com/us/en-us/company/careers.html|
Aitech|https://aitechsystems.com/careers/|cm:aitechsystems/88.004
Rise|https://risecodes.com/|cm:risecodes/A9.000
Ribbon Communications|https://ribboncommunications.com/company/careers|
Pyramid Analytics|https://www.pyramidanalytics.com/company/careers/|
MMDSmart|http://www.mmdsmart.com/jobs#who-we-are|
Dazz|https://www.dazz.io/careers|gh:dazzinc
AKEYLESS|https://www.akeyless.io/careers/|
eTeacher|https://www.eteachergroup.com/careers/|
Tarya|https://www.taryafintech.com/careers/|
Speedata|https://www.speedata.io/careers-23|
Aerospike|https://aerospike.com/careers/|
Remilk|https://www.remilk.com/careers|
Aniview|https://www.aniview.com/careers/|
Enercon|https://www.enercon.de/en/jobs-careers/working-at-enercon|cm:enercon/A4.00D
Variantyx|https://www.variantyx.com/company/careers-benefits/|
DRS RADA Technologies|https://www.drsrada.com/careers|
Padagis|https://www.padagis.com/careers/|
EverC|https://www.everc.com/careers|
Eltek|https://www.nisteceltek.com/about-us/eltek-careers/|
Diagnostic Robotics|https://www.diagnosticrobotics.com/careers|
hiSky SCS|https://hiskysat.com/careers/|
Onebeat|https://1beat.com/careers/|
Sealights Technologies|https://www.sealights.io|cm:sealights/C5.008
Phytech|https://www.phytech.com/careers|
Team Cymru|https://www.team-cymru.com/careers|
Duda|https://www.duda.co/|gh:duda
Zafran Security|https://www.zafran.io/careers|
CropX|https://cropx.com/careers/|
Believer Meats|https://www.believermeats.com/careers|
Made 4 Net|https://made4net.com/careers/|
BrandShield|https://www.brandshield.com/|cm:brandshield/13.002
FullPath|https://www.fullpath.com/careers|cm:fullpath/54.002
Verily Israel|https://verily.com/about-us/careers|
SeeTrue|https://seetrue.ai/careers/|
deepdub|https://deepdub.ai/careers|
Trellix|https://careers.trellix.com/|
Guardz|https://guardz.com/careers/|
Skybox Security|https://www.skyboxsecurity.com/company/careers|
Teridion Technologies|https://www.teridion.com/careers/|
Gloat|https://gloat.com/careers/|cm:gloat/E5.000
ada|https://www.ada.org/jobs-at-the-ada|
AlgoSec|https://www.algosec.com/lp/careers/|
RAD|https://radtech.ca/en/job/|
Maxlinear|https://www.maxlinear.com/company/careers|
NeuReality|https://www.neureality.ai/careers/|
Playstudios|https://www.playstudios.com/careers/|cm:playstudios/E2.00B
SailPoint|https://www.sailpoint.com/company/careers/|
Storemaven|https://www.storemaven.com/|cm:storemaven/45.00F
Miraclon|https://www.miraclon.com/about/careers/|
SolarWinds|https://jobs.solarwinds.com/|
ImmPACT Bio|https://immpact-bio.com/careers/|
Uniphore|https://www.uniphore.com/careers/|
Waterfall Security Solutions|https://waterfall-security.com/about-waterfall/careers/|cm:waterfall-security/C7.009
Bottomline Technologies|https://www.bottomline.com/us/about/careers|
Jabil|https://careers.jabil.com/en/|
AquaMaof|https://www.aquamaof.com/careers/|
Sequans Communications|https://sequans.com/company/careers/|
Applause|https://www.applause.com/jobs/|
Rockwell Automation|https://www.rockwellautomation.com/en-us/company/careers.html|
Digital Turbine|https://www.digitalturbine.com/careers/|lv:digitalturbine
Rimed|https://rimed.com/careers/|
Cylus|https://www.cylus.com/careers|
Qwilt|https://www.qwilt.com/careers/|
WSC Sports Technologies|https://wsc-sports.com/|cm:wsc-sports/93.007
Cybellum|https://cybellum.com/careers/|
Guesty|https://www.guesty.com/careers/|cm:guesty/10.000
D-Fend Solutions|https://www.d-fendsolutions.com/|lv:d-fendsolutions
Bringoz Technologies|https://www.bringoz.com/careers/|
Lendbuzz|https://www.lendbuzz.com/careers|
Deep Instinct|https://www.deepinstinct.com/|cm:deepinstinct/72.00A
DealHub|https://dealhub.io/|cm:dealhub/86.005
Seemplicity|https://seemplicity.io/careers/|
LiveU|https://www.liveu.tv/company/careers|cm:liveu/90.00C
SafeBase|https://safebase.io/careers|
Aidoc|https://www.aidoc.com/about/careers/|cm:Aidoc/B4.007
Siemens|https://www.siemens.com/global/en/company/jobs.html|
Accenture|https://www.accenture.com/us-en/careers|
SeeTree|https://www.seetree.ai/careers|
Surecomp|https://surecomp.com/careers/|cm:Surecomp/24.00E
Variscite|https://www.variscite.com/careers|
BIRD Aerosystems|https://www.birdaero.com/|cm:birdaero/97.006
Twine Solutions|https://twine-s.com/careers/|
Retym|https://www.retym.com/careers/|cm:retym/C6.003
Oosto|https://oosto.com/careers/|
AutoFleet|https://autofleet.io/careers|
STMS|https://labos.co/careers/|
ART Medical|https://artmedical.com/careers/|
Tribu|https://app.we-tribu.com/opportunities|
Netafim|https://www.netafim.com/en/career/|cm:netafim/B7.002
Zoomd|https://zoomd.com/zoomd-careers/|
Hexa|https://www.hexa3d.io/careers/|
CardinalOps|https://cardinalops.com/|cm:cardinalops/66.005
Twist Bioscience|https://www.twistbioscience.com/company/careers|
Essence Security|https://www.essence-grp.com/about/careers/|
Logz.io|https://logz.io/careers/|
GigaSpaces Technologies|https://www.gigaspaces.com/|cm:gigaspaces/C5.00E
Espro Acoustiguide|https://www.acoustiguide.com/careers/|
CommScope|https://jobs.commscope.com/|
Viaccess-Orca|https://www.viaccess-orca.com/careers|
Start.io|https://www.start.io/join-us/|cm:start.io/b2.004
BlueWind Medical|https://bluewindmedical.com/careers/|
MDI Health|https://www.mdihealth.com/home/careers/|
Texas Instruments|https://careers.ti.com/|
Recipharm|https://www.recipharm.com/careers|
Inuitive|https://www.inuitive-tech.com/careers/|
Zynga|https://www.zynga.com/jobs/careers/|
Moonshot Marketing|https://www.moonshot-marketing.com/careers|
Blink|https://www.blinkops.com/careers|
Samsung Semiconductors|https://semiconductor.samsung.com/about-us/careers/|
Leverate|https://leverate.com/careers/|
Vulcan Cyber|https://vulcan.io/careers/|
Eko|https://eko.com/careers|
YOOBIC|https://careers.yoobic.com/connect/login|
MantisVision|https://mantis-vision.com/careers/|
Prisma Photonics|https://www.prismaphotonics.com/|cm:prismaphotonics/18.00C
Homez|https://www.homez.com/careers|
Lynx.MD|http://careers.lynx.md/|bz:lynx-md
NOVELSAT|https://novelsat.com/careers/|
Bayer|https://www.bayer.com/en/career|
Anecdotes|https://www.anecdotes.ai/careers|
Coinbase Israel|https://www.coinbase.com/|gh:Coinbase
Hi Auto|https://hi.auto/careers/|
CWT|https://careers.mycwt.com/|
AGS|https://careers.playags.com/|
SatixFy|https://www.satixfy.com/careers/|
Nordson|https://www.nordson.com/en/about-us/careers|
Genesys|https://www.genesys.com/company/careers|
CyberInt|https://cyberint.com/careers/|
Magic Software Enterprises|https://www.magicsoftware.com/about-us/careers/|
CEVA|https://www.cevalogistics.com/en/careers|cm:ceva/76.005
Agoda.com|https://careersatagoda.com/|
IdeoDigital|https://www.ideo-digital.com/careers/|
Raicol Crystals|https://raicol.com/careers|
Nokia|https://www.nokia.com/about-us/careers/|
TechSee Augmented Vision|https://techsee.me/careers/|
Gevasol|https://www.gevasol.com/gevasol-careers/|
Beach Bum|https://www.bbumgames.com/careers/|
REE Automotive|https://ree.auto/about/career/|cm:ree/D3.00B
IBM|https://www.ibm.com/careers|
Holisto|https://www.holisto.com/|cm:holisto/76.001
Aiven|https://aiven.io/careers|gh:aiven36
Attenti Electronic Monitoring Group|https://www.attentigroup.com/careers/|
Artlist|https://www.artlistjobs.io/|
GoTo|https://gotoglobal.com/careers/|
Thales|https://careers.thalesgroup.com/global/en/home|
CYREBRO|https://www.cyrebro.io/careers/|
Fairmatic|https://www.fairmatic.com/careers|
F5 Networks|https://www.f5.com/company/careers/|
Agora|https://agorareal.com/careers/|cm:agora/08.007
Upstream Security|https://upstream.auto/careers/|cm:upstream/E4.003
Orchestra Group|https://orchestragroup.com/about/#careers|
Descope Technologies|https://careers.descope.com/|bz:descope
MediCane|https://medicane.net/careers/|
FTS|https://ftsco.com/careers/|
Novo Nordisk|https://www.novonordisk.com/careers.html|
StoreDot|https://www.store-dot.com/careers|
Unit Finance|https://www.unit.co/careers|
Cymbio|https://www.cym.bio/careers/|
Locusview|https://www.locusview.com/careers/|cm:locusview/25.002
Cimatron|https://sandvik.wd3.myworkdayjobs.com/cimatron-jobs|
VITEC|https://www.vitec.com/about/careers|
BMC Software|https://www.bmc.com/careers/careers.html|
Sentrycs|https://sentrycs.com/careers/|
Notal Vision|https://notalvision.com/careers|
Tenable|https://www.tenable.com/careers|
Ultima Genomics|https://www.ultimagenomics.com/careers/|
Mindojo|http://www.mindojo.com/careers.html|
Netline|https://netlinetech.com/careers|
Syte|https://www.syte.ai/careers/|
Tastewise|https://tastewise.io/careers|cm:tastewise/F8.000
Magic Leap|https://www.magicleap.com/careers|
Senstar Technologies|https://senstar.com/careers/|
Imagen|https://www.imagen-ai.com|cm:imagen-ai/78.00F
HolistiCyber|https://holisticyber.com/careers/|
Wolt|https://careers.wolt.com/|
FireArc|https://fire-arc.com/careers/|
LSports|https://www.lsports.eu/careers/|cm:lsports/26.002
Barracuda Networks|https://www.barracuda.com/company/careers|
Parallel Wireless|https://www.parallelwireless.com/careers/|lv:parallelwireless
Cynerio|https://www.cynerio.com/careers|
Continuity|https://www.continuitysoftware.com/careers/|
Reco|https://www.reco.ai/careers|
SiteAware|https://www.siteaware.com/careers/|
Flytrex Aviation|https://www.flytrex.com/careers|
Avaya|https://www.avaya.com/en/about-avaya/careers/welcome/|
ZOLL Medical|https://www.zoll.com/contact/careers-at-zoll|
NoTraffic|https://notraffic.tech/careers/|
Legit Security|https://www.legitsecurity.com/|cm:legitsecurity.com/37.004
Aurora Labs|https://www.auroralabs.com/careers/|
Pinecone|https://www.pinecone.io/careers/|
Verifone|https://verifone.com/|gh:verifone
Yaskawa|https://www.yaskawa.com/about-us/careers|
Redwood International Sports|https://redwoodinternationalsports.com/en/Home/OpenJobs|
Arpeely|https://www.arpeely.com/|cm:arpeely/57.001
Cisco Systems|https://www.cisco.com/c/en/us/about/careers.html|
ControlUp|https://www.controlup.com/company/careers/|
MachineTranslation.com|https://www.tomedes.com/careers|
AstraZeneca|https://careers.astrazeneca.com/|
Shinez|http://www.shinez.io/careers|
Align Technology|https://jobs.aligntech.com/careers|
Beamr|https://beamr.com/|cm:beamr/A9.00B
Red Hat|https://www.redhat.com/en/jobs|
Trigo|https://www.trigoretail.com/careers/|cm:trigo/A6.005
DSG|https://dsg.ai/careers|
Universal McCann|https://www.umww.com/jobs/|
Xerox|https://www.xerox.com/en-us/jobs|
NI|https://www.ni.com/en/about-ni/careers.html|
Bright Data|https://brightdata.com/careers|
E.ON|https://jobs.eon.com/en|
KayHut|https://kayhut.com/careers|
Seeking Alpha|https://jobs.seekingalpha.com/|
Medcase|https://www.medcase.health/careers|
Shopic|https://www.shopic.co/career/|cm:shopic/E6.002
Media Force|https://mediaforce.com/careers/index.php|
Incredibuild|https://www.incredibuild.com/career|
Spinomenal|https://spinomenal.com/careers/|
Nominal|https://nominal.so/|cm:nominal/E8.003
Zone7|https://zone7.ai/careers/|
YouAppi|https://youappi.com/careers/|
CTERA Networks|https://www.ctera.com/company/careers/|
CONTROP Precision Technologies|https://www.controp.com/careers/|
Hyro|https://www.hyro.ai/careers/|
Juganu|https://juganu.com/careers/|
Nuvei|https://nuvei.com/company/careers/|
Thrive DX|https://thrivedx.com/careers|cm:thrivedx/A7.009
Sensi.ai|https://www.sensi.ai/careers|
NCR Corporation|https://www.ncratleos.com/careers|
Driivz|https://driivz.com/careers-in-driivz/|cm:driivz/C4.00B
Frontegg|https://frontegg.com/careers|cm:frontegg/77.009
Humanz|https://www.humanz.com/careers/|
VC: Viola|https://careers.viola-group.com|getro:careers.viola-group.com#6263
VC: Grove Ventures|https://careers.grovevc.com|getro:careers.grovevc.com#9398
VC: TLV Partners|https://jobs.tlv.partners|getro:jobs.tlv.partners
VC: IBEX Investors|https://jobs.ibexinvestors.com|getro:jobs.ibexinvestors.com
VC: Insight Partners|https://jobs.insightpartners.com|getro:jobs.insightpartners.com
VC: Square Peg|https://squarepeg.getro.com|getro:squarepeg.getro.com
VC: Lux Capital|https://jobs.luxcapital.com|getro:jobs.luxcapital.com
VC: Flashpoint|https://jobs.flashpointvc.com|getro:jobs.flashpointvc.com
VC: Designer Fund|https://jobs.designerfund.com|getro:jobs.designerfund.com
VC: Group 11|https://jobs.group11.vc|getro:jobs.group11.vc
VC: b2venture|https://jobs.b2venture.vc|getro:jobs.b2venture.vc
VC: Alumni Ventures|https://jobs.av.vc|getro:jobs.av.vc
VC: JVP|https://jobs.jvpvc.com/jobs|pg:https://jobs.jvpvc.com/jobs
VC: Team8 (portfolio + stealth)|https://team8.vc/careers/|cm:team8/61.003
Quantum Source|https://www.qs-labs.com|
Masterschool|https://www.masterschool.com/|
Finout|https://www.finout.io/|
QuantHealth|https://boards.eu.greenhouse.io/quanthealth|
Brava Security|https://brava.security|
Magenta Medical|https://magentamed.com/careers/|
Volumez|https://volumez.com/careers/|
Tailor Brands|https://www.tailorbrands.com/|
Swimm|https://swimm.io/|
Laguna Health|https://www.lagunahealth.com/our-team#open-positions-section|
Nexite|https://nexite.io/|
Tabit|https://www.tabit.cloud/careers/|
OpenEyes|https://openeyes.com/|
Lumen|https://jobs.lumen.com/|
Stream Elements|https://streamelements.com|
Aquant|https://www.aquant.ai/|
Incredo|https://www.incredosugar.com/|
Salvador Technologies|https://www.salvador-tech.com/|
Knostic|https://www.knostic.ai/|
Lumigo|https://lumigo.io/|
Applicaster|https://www.applicaster.com/|
Medisafe|https://www.medisafe.com/|
Perception Point|https://perception-point.io/|
Blockaid|https://www.blockaid.io/|
Oasis|https://www.oasis.security/careers|
Savvy|https://www.savvy.security|
Trustmi|https://www.trustmi.ai/about-us#career|
Lema|https://www.lema.ai|
accessiBe|https://accessibe.com/|
Appcharge|https://appcharge.com/jobs/game-designer/|
At-Bay|https://www.at-bay.com/|
Atmosec|https://www.atmosec.com/|
Bloom Security|https://bloom.security/|
CopilotKit|https://www.copilotkit.ai/|
DeVOcean Security|https://www.devocean.security/careers|
Healthee|https://healthee.com/|
Kooply|https://kooply.com/|
Mitiga|https://www.mitiga.io/|
Qedma|https://www.qedma.com/|
Refine Intelligence|https://www.refineintelligence.com/|
Rewire|https://www.rewire.com/|
Shift Security|https://www.shift.security/|
Sola Security|https://sola.security/careers/|
Statement|https://www.statement.io/|
Sweet Security|https://www.sweet.security/|
Way Security|https://www.way.security/|
Zipher|https://zipher.ai/|
Bay|https://bay.io|
Novee|https://www.novee.io/|
Native|https://native.security/|
Opti|https://www.opti.io|
MIND|https://mind.io/|
Miggo|https://www.miggo.io/|
Hush Security|https://www.hush.security/|
Valence Security|https://www.valencesecurity.com/|
Autonomous Security|https://a16y.ai/|
Eureka Security|https://www.eureka.security/|
Minimus|https://www.minimus.io/|
Own|https://www.ownbackup.com/|
Apono|https://www.apono.io/careers/|
Blink Ops|https://www.blinkops.com/|
Classiq|https://www.classiq.io/|
Adaptive Shield|https://www.adaptive-shield.com/|
Augury|https://www.augury.com/careers/|
Base|https://base.ai|
Bites|https://www.mybites.io/|
Blings|https://blings.io/|
Codefresh|https://codefresh.io/|
Datos|https://www.datos-health.com/|
Dot Compliance|https://www.dotcompliancesuite.com|
EasySend|https://easysend.io|
EverAfter|https://www.everafter.ai/|
Evinced|https://www.evinced.com/|
Firefly|https://www.comeet.com/jobs/firefly/39.000|
Navina|https://www.navina.ai/|
Quantum Art|https://www.quantum-art.tech/|
Seal Security|https://www.seal.security/careers|
TensorLeap|https://tensorleap.ai/|
Upright|https://www.uprightpose.com/|
Watchful|https://www.watchful.io/careers|
Lightricks|https://careers.lightricks.com/|gh:lightricks
Connecteam|https://connecteam.com/|
SKAI|https://skai.io/|cm:skai/22.00A
Simply|https://www.hellosimply.com/|
Panjaya|https://www.panjaya.ai/|
Backslash|https://www.backslash.security/careers|
BeamUp|https://www.beamup.ai|
Canditech|https://www.canditech.io/|
Capitalise|https://www.capitalise.ai/|
DagsHub|https://dagshub.com/|
Swish AI|https://swish.ai/|
Definity|https://www.definity.ai|
Entro Security|https://entro.security/|
Frontitude|https://www.frontitude.com/|
Kovrr|https://www.kovrr.com/careers|
NeuroBlade|https://www.neuroblade.com|
Parter|https://parter.ai|
RGo Robotics|https://www.rgorobotics.ai/|
SecondNature|https://secondnature.ai/|
Sedric|https://www.sedric.ai/careers|
Staircase|https://staircase.ai/careers/|
Theator|https://www.theator.io|
# New entries go at the END: companies are stored in buckets by list position.
VC: Vertex Ventures Israel|https://jobs.vertexventures.co.il|getro:jobs.vertexventures.co.il#238
# Elron Ventures portfolio (active, Israel) — added 2026-11-30 after Elron's job board went offline
Raven|https://raven.io/|
CyberRidge|https://www.cyber-ridge.com/|
Red Access|https://redaccess.io/|
ZeroPort|https://www.zeroport.com/|
Tamnoon|https://tamnoon.io/|
Ironscales|https://ironscales.com/|
Breeze Security|https://www.breezesec.com/|
Cyvers|https://www.cyvers.ai/|
Wonder Robotics|https://www.wonderbotics.com/|
Zengo|https://www.zengo.com/|
Aryon Security|https://www.aryon.security/|
Concentric AI|https://concentric.ai/|
Edge226|https://edge226.com/|
ONE Technologies (staffing)|https://www.alljobs.co.il/Employer/HP/Default.aspx?cid=234465|pg:https://www.alljobs.co.il/Employer/HP/Default.aspx?cid=234465
ONE Technological Solutions (staffing)|https://www.alljobs.co.il/m/p/company?cid=61904|pg:https://www.alljobs.co.il/m/p/company?cid=61904
Taldor (staffing)|https://www.alljobs.co.il/Employer/HP/default.aspx?cid=313318|pg:https://www.alljobs.co.il/Employer/HP/default.aspx?cid=313318
Taldor careers|https://www.taldor.co.il/|
SQLink|https://www.sqlink.com/career/|pg:https://www.sqlink.com/career/
10BIS|https://www.10bis.co.il/|
Activefence|https://www.activefence.com/careers/|
Aeronautics|https://aeronautics-sys.com/|
Airwallex|https://www.airwallex.com/careers|
AllCloud|https://allcloud.io/|
Asperii|https://asperii.com/|
Beaconcure|https://beaconcure.com/|
BeyondTrust|https://www.beyondtrust.com/careers|
Camunda|https://camunda.com/careers/|
Candex|https://www.candex.com/|
Clarivate|https://clarivate.com/careers/|
Commbox|https://www.commbox.io/|
Cust2Mate|https://www.cust2mate.com/|
Decart|https://decart.ai/|
DoubleVerify|https://doubleverify.com/careers/|
Duve|https://duve.com/|
Eleos Health|https://eleos.health/|
Empathy|https://www.empathy.co/|
Entitle|https://www.entitle.io/|
ExpressVPN|https://www.expressvpn.com/|
Flytrex|https://www.flytrex.com/|
Flywire|https://www.flywire.com/|
Fortinet|https://www.fortinet.com/corporate/careers|
Groundcover|https://www.groundcover.com/|
HyperGuest|https://hyperguest.com/|
Immunai|https://www.immunai.com/|
InspireMD|https://inspiremd.com/|
Intango|https://intango.com/|
MDClone|https://www.mdclone.com/|
MaterialZone|https://www.materialzone.com/|
Mindspace|https://www.mindspace.me/|
Mize|https://mize.tech/careers/|pg:https://mize.tech/careers/
Mobileye|https://www.mobileye.com/careers/|
MongoDB|https://www.mongodb.com/careers|
Moovit|https://moovit.com/|
MyHeritage|https://www.myheritage.com/|
Nagomi|https://nagomisecurity.com/|
Nanit|https://www.nanit.com/|
Nebius|https://nebius.com/|
Ness|https://www.ness.com/|
NetApp|https://www.netapp.com/company/careers/|
Nokod (Kanopy)|https://kanopysecurity.com/|
OX Security|https://www.ox.security/|
Overwolf|https://www.overwolf.com/|
Papaya Gaming|https://papayagaming.com/|
Peerspot|https://www.peerspot.com/|
Pixellot|https://www.pixellot.tv/|
Plus500|https://www.plus500.com/|
PointFive|https://www.pointfive.co/|
Pontera|https://pontera.com/|
Powtoon|https://www.powtoon.com/|
Razor Labs|https://www.razor-labs.com/|
Reflectiz|https://www.reflectiz.com/|
Remitly|https://www.remitly.com/|
Riverside.fm|https://riverside.fm/|
Shift4|https://shift4.com/careers|pg:https://shift4.com/careers
Spikerz|https://spikerz.com/|
TechSee|https://techsee.com/|
Triple Whale|https://www.triplewhale.com/|
Trullion|https://trullion.com/|
Twine Security|https://www.twinesecurity.com/|
Tymely|https://tymely.com/|
UNIPaaS|https://www.unipaas.com/|
Ubeya|https://www.ubeya.com/|
Visitt|https://visitt.io/|
WeSki|https://www.weski.com/|
Winn.ai|https://winn.ai/|
WiseStamp|https://www.wisestamp.com/|
Wonderful|https://www.wonderful.ai/|
Workato|https://www.workato.com/|
Workday|https://www.workday.com/en-us/company/careers/|
Workiz|https://www.workiz.com/|
Zutacore|https://www.zutacore.com/|
vcita|https://www.vcita.com/|
Appdome|https://www.appdome.com/|
Astrix Security|https://astrix.security/|
Bagel AI|https://www.bagel.ai/|
Ballerine|https://www.ballerine.com/|
Bolt|https://bolt.com/|
Brandlight|https://brandlight.ai/|
BuyMe|https://www.buyme.co.il/|
Comet|https://www.comet.com/|
Contentsquare|https://contentsquare.com/|
CytoReason|https://www.cytoreason.com/|
Elad Systems|https://www.elad.co.il/|
Fireblocks|https://www.fireblocks.com/|
GE HealthCare|https://www.gehealthcare.com/careers|
Gimmonix|https://www.gimmonix.com/|
Hello Heart|https://helloheart.com/|
HoneyBook|https://www.honeybook.com/|
HPE|https://careers.hpe.com/|
IAI|https://www.iai.co.il/|
Imperva|https://www.imperva.com/|
Intel|https://jobs.intel.com/|
Lightblocks|https://www.lightblocks.com/|
LinearB|https://linearb.io/|
Locwise|https://www.locwise.com/|
Mastercard|https://careers.mastercard.com/|
Morphisec|https://www.morphisec.com/|
Nanolock Security|https://www.nanolocksecurity.com/|
NCR Voyix|https://www.ncrvoyix.com/|
NextVision|https://www.nextvision-sys.com/|
Nexxen|https://www.nexxen.com/|
PassportCard|https://www.passportcard.co.il/career-labs/|pg:https://www.passportcard.co.il/career-labs/
Qualcomm|https://www.qualcomm.com/company/careers|
Renesas|https://www.renesas.com/|
Resonai|https://www.resonai.com/careers|pg:https://www.resonai.com/careers
Rhino Health|https://www.rhinohealth.com/|
Unity|https://unity.com/careers|
Upland Software|https://uplandsoftware.com/|
Waves Audio|https://www.waves.com/|
Yad2|https://www.yad2.co.il/|
Rubrik|https://www.rubrik.com/company/careers|
ServiceNow|https://careers.servicenow.com/|
Millennium|https://www.mlp.com/careers/|
`;
const parseCompanies = txt => txt.trim().split("\n").map(l => l.split("|")).filter(p => p[1] && p[1].startsWith("http")).map(([n, u, h]) => ({ n: n.trim(), u: u.trim(), h: (h || "").trim() }));
const COMPANIES = parseCompanies(COMPANIES_TXT);
