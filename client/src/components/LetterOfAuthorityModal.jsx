import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  X, 
  Printer, 
  Copy, 
  Check, 
  Download, 
  RotateCcw, 
  Save, 
  Building, 
  Ship, 
  ShieldCheck, 
  FileText, 
  FileCheck,
  Settings, 
  Eye, 
  Edit3, 
  Sparkles,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Layers,
  ChevronDown,
  Stamp
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

export default function LetterOfAuthorityModal({
  isOpen,
  onClose,
  blRecord,
  lookups = {},
  onSaveTemplateSuccess
}) {
  const { token } = useAuth();
  const { addToast } = useToast();
  const printRef = useRef(null);

  // Available Shipping Line Templates
  const defaultTemplates = useMemo(() => [
    {
      carrier_key: 'maersk',
      carrier_name: 'Maersk Line',
      recipient_header: 'THE IMPORTS MANAGER\nMAERSKLINE\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
      salutation: 'DearSir/Madam.',
      subject_template: 'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}',
      body_template: "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.",
      signatory_closing: 'Yours Faithfully,',
      signatory_title: 'MANAGER/DIRECTOR'
    },
    {
      carrier_key: 'msc',
      carrier_name: 'Mediterranean Shipping Company (MSC)',
      recipient_header: 'REF: B/L NO: {{BL_NO}}\nDATE: {{LETTER_DATE}}\nTo:\nMSC Mediterranean Shipping Company S.A.\nc/o Ocean Freight (EA) LTD\nMSC Plaza, Moi Avenue, Mombasa, Kenya.',
      salutation: 'Dear Sirs,',
      subject_template: 'Re: Authorisation to agents, B/L NO: {{BL_NO}}',
      body_template: 'We write to inform you that this company has appointed {{CLEARING_AGENT_NAME}} to act as our agents, and that we have authorised them to act on our behalf in effecting delivery of consignments that we have shipped with MSC Mediterranean Shipping Company S.A. (“MSC”).\n\nThe purpose of this letter is to clarify the terms on which we have granted authority to {{CLEARING_AGENT_NAME}}:\n\n1.\tWe expressly authorise {{CLEARING_AGENT_NAME}} to request delivery from MSC of goods consigned or endorsed to {{CONSIGNEE_NAME}} under original bills of lading, and consigned to {{CONSIGNEE_NAME}} under Bill of lading / sea waybills no: {{BL_NO}}\n\n2.\tWe expressly authorise MSC to release our goods to {{CLEARING_AGENT_NAME}} upon presentation of an original bill of lading, or identification against a sea waybill of lading, unless we have given prior notice to the contrary to MSC in writing.\n\n3.\tIn consideration of MSC complying with our above request, we hereby agree to indemnify MSC and Ocean Freight (EA) LTD, their respective servants and agents and to hold all of you harmless in respect of any liability, loss, damage or expenses of whatsoever nature which any of them may sustain by reason of delivering the cargo in accordance with our request.\n\n4.\tNothing in this letter operates to relieve MSC of any of its obligations or liabilities under the contract of carriage.\n\n5.\tThe validity of this letter of authority will cease twelve (12) months from the date of this letter, after which time the authorisation shall be deemed to have expired. Within that 12-month period, we reserve the right to cancel this authorisation at any time by notification to MSC in writing.\n\nIf you have any queries, please do not hesitate to contact us.',
      signatory_closing: 'Yours faithfully,',
      signatory_title: '( MR. ALI ) {{CONSIGNEE_NAME}}\n[ {{CONSIGNEE_ADDRESS}}\n{{CONSIGNEE_COUNTRY}} ]'
    },
    {
      carrier_key: 'cmacgm',
      carrier_name: 'CMA CGM Group',
      recipient_header: "LETTER OF AUTHORITY\nFrom: {{CONSIGNEE_NAME}} {{CONSIGNEE_ADDRESS}} {{CONSIGNEE_COUNTRY}}\nTo: CMA CGM SA, 4 Quai d'Arenc - 13002 Marseille, France (“the Carrier”, \"You\", \"Your\")\nB/L Number: {{BL_NO}}\nImporter Code: {{CONSIGNEE_TAX_CODE}}",
      salutation: 'Dear Sirs,',
      subject_template: '',
      body_template: 'We expressly authorize the company {{CLEARING_AGENT_NAME}} to take delivery of goods for our account including (but not limited to) customs handling and more generally to request delivery from the Carrier of goods consigned or endorsed to Us under original bills of lading, and/or consigned to Us under sea waybills including requesting release of any delivery order to the Authorized Party. The Authorised Party is authorised to sign all related documentation and agreements in Our name and/or on Our behalf and hereby request the Carrier to act in accordance therewith.\n\nWe hereby irrevocably and unconditionally undertake to indemnify and hold the Carrier, its underwriters, subsidiaries, agencies, sub-agencies, sub-contractors, Master and vessel(s) carrying goods under the original bills of lading or sea waybills endorsed or consigned to Us, all their directors and employees harmless in respect of any claim, liability, loss or damage of whatsoever nature (including fines, penalties, legal fees and expenses) which they may sustain arising out of or in connection with complying with Our instructions and undertake that we shall not make any claim, nor issue any proceedings, for wrongful or improper delivery of goods.\n\nWe expressly declare that Carrier shall be entitled to collect all freights, fees and charges (including without limitation demurrage, detention and storage charges) with regard to any of Our goods consignments from the Authorized Party; notwithstanding the foregoing, We are and remain primarily liable for all such freights, fees and charges towards the Carrier.\n\nWe hereby agree that this letter of authority shall be governed by and construed in accordance with the laws of France and that any dispute which may arise out of or in connection with this letter of authority be submitted to the exclusive jurisdiction of the commercial court of Marseille, France. Notwithstanding the foregoing, We agree that proceedings may be instituted against any person liable hereunder in the courts having jurisdiction in the place where any person liable hereunder has its registered office.\n\nWe confirm having read and accept to be bound by the terms and conditions of the CMA CGM bill of lading which are located on the CMA CGM Web site at the following address: http://www.cma-cgm.com/products-services/shipping-guide/bl-clauses.',
      signatory_closing: 'Best regards,',
      signatory_title: '[ DIRECTOR ]\n[ {{CONSIGNEE_NAME}} ]\n[ IMRAN ]\n[ {{CMA_DATE}} ]'
    },
    {
      carrier_key: 'hapag',
      carrier_name: 'Hapag-Lloyd AG',
      recipient_header: 'REF: B/L NO: {{BL_NO}}\nDATE: {{LETTER_DATE}}\nTo:\nHapag-Lloyd AG\n{{DISCHARGE_PORT_CITY}}, {{DISCHARGE_COUNTRY}}',
      salutation: 'Dear Sirs,',
      subject_template: 'Re: Authorisation to agents, B/L NO: {{BL_NO}}',
      body_template: 'We write to inform you that this company has appointed {{CLEARING_AGENT_NAME}} to act as our agents, and that we have authorised them to act on our behalf in effecting delivery of consignments that we have shipped with Hapag-Lloyd AG (“Hapag-Lloyd”).\n\nThe purpose of this letter is to clarify the terms on which we have granted authority to {{CLEARING_AGENT_NAME}}:\n\n1.\tWe expressly authorise {{CLEARING_AGENT_NAME}} to request delivery from Hapag-Lloyd of goods consigned or endorsed to {{CONSIGNEE_NAME}} under original bills of lading, and consigned to {{CONSIGNEE_NAME}} under Bill of lading / sea waybills no: {{BL_NO}}\n\n2.\tWe expressly authorise Hapag-Lloyd to release our goods to {{CLEARING_AGENT_NAME}} upon presentation of an original bill of lading, or identification against a sea waybill of lading, unless we have given prior notice to the contrary to Hapag-Lloyd in writing.\n\n3.\tIn consideration of Hapag-Lloyd complying with our above request, we hereby agree to indemnify Hapag-Lloyd, its servants and agents and to hold all of you harmless in respect of any liability, loss, damage or expenses of whatsoever nature which any of them may sustain by reason of delivering the cargo in accordance with our request.\n\n4.\tNothing in this letter operates to relieve Hapag-Lloyd of any of its obligations or liabilities under the contract of carriage.\n\n5.\tThe validity of this letter of authority will cease twelve (12) months from the date of this letter, after which time the authorisation shall be deemed to have expired. Within that 12-month period, we reserve the right to cancel this authorisation at any time by notification to Hapag-Lloyd in writing.\n\nIf you have any queries, please do not hesitate to contact us.',
      signatory_closing: 'Yours faithfully,',
      signatory_title: '( MR. ALI ) {{CONSIGNEE_NAME}}\n[ {{CONSIGNEE_ADDRESS}}\n{{CONSIGNEE_COUNTRY}} ]'
    },
    {
      carrier_key: 'cosco',
      carrier_name: 'COSCO Shipping Lines',
      recipient_header: 'THE IMPORTS MANAGER\nCOSCO SHIPPING LINES\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
      salutation: 'DearSir/Madam.',
      subject_template: 'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}',
      body_template: "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.",
      signatory_closing: 'Yours Faithfully,',
      signatory_title: 'MANAGER/DIRECTOR'
    },
    {
      carrier_key: 'one',
      carrier_name: 'Ocean Network Express (ONE)',
      recipient_header: 'THE IMPORTS MANAGER\nOCEAN NETWORK EXPRESS (ONE)\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
      salutation: 'DearSir/Madam.',
      subject_template: 'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}',
      body_template: "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.",
      signatory_closing: 'Yours Faithfully,',
      signatory_title: 'MANAGER/DIRECTOR'
    },
    {
      carrier_key: 'evergreen',
      carrier_name: 'Evergreen Marine Corporation',
      recipient_header: 'THE IMPORTS MANAGER\nEVERGREEN LINE\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
      salutation: 'DearSir/Madam.',
      subject_template: 'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}',
      body_template: "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.",
      signatory_closing: 'Yours Faithfully,',
      signatory_title: 'MANAGER/DIRECTOR'
    },
    {
      carrier_key: 'wec',
      carrier_name: 'WEC Lines (Uganda) Ltd',
      recipient_header: 'The Country Manager,\nWEC Lines (Uganda) Ltd,\nKampala,\nUganda.',
      salutation: 'Dear Sir,',
      subject_template: 'RE: AUTHORISATION TO CLEAR MBL: -{{BL_NO}} CONTAINER: {{CONTAINERS_LINE}} AT {{DISCHARGE_PORT_CITY}}',
      body_template: "We hereby authorize {{CLEARING_AGENT_NAME}} 'of {{CLEARING_AGENT_ADDRESS}} as our appointed clearing Agent to pick the Delivery Order from WEC Lines and clear out our cargo from {{DISCHARGE_PORT_NAME}}. By virtue of this letter , I undertake to return the empty container(s) in good , sound, condition as released to us by Kenya Port Authority and that in case of damages , loss etc of same , to compensate you to the extent of the damage or for its full value.\n\nWe also hereby agree to indemnify you, your servants and agents and to hold all of you harmless in respect of any liability, loss or damage of whatsoever nature which you may sustain by reason of delivering the goods to our appointed clearing agent in accordance with our request.\n\nIn the event of any proceedings being commenced against you or any of your servants or agents in connection with the delivery of the goods as aforesaid , we agree to provide you or them from time to time with sufficient funds to defend the same.\n\nThanking you in advance.",
      signatory_closing: 'Yours',
      signatory_title: 'MANAGER/DIRECTOR'
    },
    {
      carrier_key: 'generic',
      carrier_name: 'Universal / Standard Carrier',
      recipient_header: 'THE IMPORTS MANAGER\n{{SHIPPING_LINE_NAME}}\n{{DISCHARGE_PORT_CITY}},{{DISCHARGE_COUNTRY}}',
      salutation: 'DearSir/Madam.',
      subject_template: 'RE: AUTHORITY LETTER FOR MBL: {{BL_NO}} // {{CONTAINERS_LINE}} // {{CONTAINERS_SUMMARY}}',
      body_template: "This is to confirm that AFRIASIA GLOBAL LOGISTICS LTD'of P.O BOX 16589 – 80100\nis the appointed clearing Agent for our shipment through the port of {{DISCHARGE_PORT_NAME}}Up toDestination.\nWe hereby agree to indemnify you, your agents fully against any delay which may occur during clearance & transportation.\nWe therefore request your kind assistance that our clearing agent may need to have the shipment cleared and delivered to our warehouse in time.\nWe thank you in advance for your usual cooperation.",
      signatory_closing: 'Yours Faithfully,',
      signatory_title: 'MANAGER/DIRECTOR'
    }
  ], []);

  // Merge DB templates with default templates
  const templatesList = useMemo(() => {
    const dbTemplates = lookups.authorityLetterTemplates || [];
    if (dbTemplates.length === 0) return defaultTemplates;

    const merged = [...defaultTemplates];
    dbTemplates.forEach(dbT => {
      const idx = merged.findIndex(m => m.carrier_key === dbT.carrier_key);
      if (idx !== -1) {
        merged[idx] = { ...merged[idx], ...dbT };
      } else {
        merged.push(dbT);
      }
    });
    return merged;
  }, [lookups.authorityLetterTemplates, defaultTemplates]);

  // Determine initial carrier key from BL shipping line name
  const detectCarrierKey = (lineName = '') => {
    const l = (lineName || '').toLowerCase();
    if (l.includes('maersk')) return 'maersk';
    if (l.includes('msc') || l.includes('mediterranean')) return 'msc';
    if (l.includes('cma')) return 'cmacgm';
    if (l.includes('wec')) return 'wec';
    if (l.includes('hapag')) return 'hapag';
    if (l.includes('cosco')) return 'cosco';
    if (l.includes('one') || l.includes('ocean network')) return 'one';
    if (l.includes('evergreen')) return 'evergreen';
    return 'maersk'; // Default to user's primary Maersk format
  };

  // State Management
  const [selectedCarrierKey, setSelectedCarrierKey] = useState('maersk');
  const [letterheadMode, setLetterheadMode] = useState('digital'); // 'digital' | 'preprinted'
  const [includeStamp, setIncludeStamp] = useState(true);
  const [customStampImage, setCustomStampImage] = useState(null);
  const [copied, setCopied] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const stampInputRef = useRef(null);

  // Consignee Letterhead state
  const [consigneeName, setConsigneeName] = useState('');
  const [consigneeAddress, setConsigneeAddress] = useState('');
  const [consigneeCountry, setConsigneeCountry] = useState('');
  const [consigneeTaxCode, setConsigneeTaxCode] = useState('');
  const [consigneeContact, setConsigneeContact] = useState('');
  const [consigneeEmail, setConsigneeEmail] = useState('');

  // Clearing Agent state
  const [clearingAgentName, setClearingAgentName] = useState("AFRIASIA GLOBAL LOGISTICS LTD");
  const [clearingAgentAddress, setClearingAgentAddress] = useState("P.O BOX 16589 – 80100");

  // Editable Letter Content state
  const [letterDate, setLetterDate] = useState('');
  const [recipientHeader, setRecipientHeader] = useState('');
  const [salutation, setSalutation] = useState('DearSir/Madam.');
  const [subjectLine, setSubjectLine] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [closingText, setClosingText] = useState('Yours Faithfully,');
  const [signatoryTitle, setSignatoryTitle] = useState('MANAGER/DIRECTOR');

  // Format Letter Date nicely
  const getFormattedDate = () => {
    const d = new Date();
    const day = d.getDate();
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const month = months[d.getMonth()];
    const year = d.getFullYear();
    
    const getOrdinal = (n) => {
      const s = ['th', 'st', 'nd', 'rd'];
      const v = n % 100;
      return n + (s[(v - 20) % 10] || s[v] || s[0]);
    };
    return `${getOrdinal(day)} ${month} ${year}`;
  };

  // Extract Container Summary and joined list
  const containerInfo = useMemo(() => {
    if (!blRecord) return { line: 'MRSU6811887-CAJU5111070', summary: '20ft x  2.' };
    const conts = blRecord.containers || [];
    if (conts.length === 0) {
      return { line: 'MRSU6811887-CAJU5111070', summary: '20ft x  2.' };
    }

    // Join container numbers with hyphen
    const line = conts.map(c => c.container_no).filter(Boolean).join('-');

    // Summarize types: count NUMBER OF CONTAINER UNITS (1 per container record), NOT cargo package qty!
    const typeCounts = {};
    conts.forEach(c => {
      let t = '20ft';
      const rawType = (c.container_type || '').toLowerCase();
      if (rawType.includes('40')) {
        t = '40ft';
      } else if (rawType.includes('20')) {
        t = '20ft';
      } else if (rawType.includes('45')) {
        t = '45ft';
      } else if (c.container_type) {
        t = c.container_type.split(' ')[0];
      }
      // Count 1 container unit per record
      typeCounts[t] = (typeCounts[t] || 0) + 1;
    });

    const summaryParts = Object.entries(typeCounts).map(([type, count]) => {
      return `${type} x  ${count}.`;
    });

    const summaryResult = summaryParts.join(' // ') || `${conts.length > 0 && conts[0].container_type?.includes('40') ? '40ft' : '20ft'} x  ${conts.length}.`;

    return {
      line: line || 'MRSU6811887-CAJU5111070',
      summary: summaryResult
    };
  }, [blRecord]);

  // Clean Port details
  const portDetails = useMemo(() => {
    if (!blRecord) return { portName: 'Mombasa', city: 'MOMBASA', country: 'KENYA' };

    const rawPort = blRecord.discharge_port || 'Port of Mombasa';
    let cleanPort = rawPort.replace(/^Port of\s+/i, '').trim();
    if (!cleanPort) cleanPort = 'Mombasa';

    const city = cleanPort.toUpperCase();
    const country = (blRecord.loading_country || 'KENYA').toUpperCase();

    return {
      portName: cleanPort,
      city: city.includes('MOMBASA') ? 'MOMBASA' : city,
      country: city.includes('MOMBASA') ? 'KENYA' : country
    };
  }, [blRecord]);

  // Initialize or re-populate when modal opens or BL changes
  useEffect(() => {
    if (!isOpen) return;

    // Detect carrier
    const initialKey = detectCarrierKey(blRecord?.shipping_line_name);
    setSelectedCarrierKey(initialKey);

    // Look up Consignee details from Ledgers
    const ledgers = lookups.ledgers || [];
    const matchedConsignee = ledgers.find(l => 
      l.name && blRecord?.consignee && l.name.trim().toLowerCase() === blRecord.consignee.trim().toLowerCase()
    );

    if (matchedConsignee) {
      setConsigneeName(matchedConsignee.name || blRecord?.consignee || 'AAFRIN INTERNATIONAL (U) LTD');
      setConsigneeAddress(matchedConsignee.address || 'PLOT NO. M424, NTINDA INDUSTRIAL AREA, KAMPALA');
      setConsigneeCountry(matchedConsignee.country || 'UGANDA');
      setConsigneeTaxCode(matchedConsignee.importer_tax_code || '1020663504');
      setConsigneeContact(matchedConsignee.contact_no || '+256 700 123 456');
      setConsigneeEmail(matchedConsignee.email || '');
    } else {
      setConsigneeName(blRecord?.consignee || 'AAFRIN INTERNATIONAL (U) LTD');
      setConsigneeAddress('PLOT NO. M424, NTINDA INDUSTRIAL AREA, KAMPALA');
      setConsigneeCountry('UGANDA');
      setConsigneeTaxCode('1020663504');
      setConsigneeContact('+256 700 123 456');
      setConsigneeEmail('');
    }

    // Look up default clearing agent
    const clearingLedger = ledgers.find(l => 
      l.name && (l.name.includes('AFRIASIA') || l.group_name === 'Shipping Agents' || l.group_name === 'Custom House Agents')
    );

    if (clearingLedger) {
      setClearingAgentName(clearingLedger.name || 'AFRIASIA GLOBAL LOGISTICS LTD');
      setClearingAgentAddress(clearingLedger.address || 'P.O BOX 16589 – 80100');
    } else {
      setClearingAgentName("AFRIASIA GLOBAL LOGISTICS LTD");
      setClearingAgentAddress("P.O BOX 16589 – 80100");
    }

    setLetterDate(getFormattedDate());
    applyTemplate(initialKey);
  }, [isOpen, blRecord, lookups]);

  // MSC Date Format Helper: e.g. 17TH 12.2025
  const getMscFormattedDate = () => {
    const d = new Date();
    const day = d.getDate();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const getOrdinal = (n) => {
      const s = ['TH', 'ST', 'ND', 'RD'];
      const v = n % 100;
      return n + (s[(v - 20) % 10] || s[v] || s[0]);
    };
    return `${getOrdinal(day)} ${month}.${year}`;
  };

  // CMA CGM Date Format Helper: e.g. 04-01-2026
  const getCmaFormattedDate = () => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  };

  // Apply template values with tokens replaced
  const applyTemplate = (carrierKey) => {
    const template = templatesList.find(t => t.carrier_key === carrierKey) || templatesList[0];
    if (!template) return;

    const blNo = blRecord?.bl_no || 'CHN2880271';
    const containersLine = containerInfo.line;
    const containersSummary = containerInfo.summary;
    const dischargePort = portDetails.portName;
    const dischargeCity = portDetails.city;
    const dischargeCountry = portDetails.country;
    const cName = consigneeName || blRecord?.consignee || 'AAFRIN INTERNATIONAL ( U ) LTD';
    const cAddr = consigneeAddress || 'PLOT M424 NTINDA INDUSTRIAL AREA';
    const cCountry = consigneeCountry || 'KAMPALA UGANDA';
    const cTax = consigneeTaxCode || '1020663504';
    const agName = clearingAgentName || 'Afriasia Global Logistics Limited';
    const agAddr = clearingAgentAddress || 'P.O BOX 16589 – 80100';
    const lineName = blRecord?.shipping_line_name || 'CMA CGM';
    const vesselVoyage = blRecord?.vessel_no ? `${blRecord.vessel_no} ${blRecord.voyage_no || ''}`.trim() : 'OCEAN CARRIER';

    const replaceTokens = (str = '') => {
      return str
        .replace(/\{\{BL_NO\}\}/g, blNo)
        .replace(/\{\{CONTAINERS_LINE\}\}/g, containersLine)
        .replace(/\{\{CONTAINERS_SUMMARY\}\}/g, containersSummary)
        .replace(/\{\{DISCHARGE_PORT_NAME\}\}/g, dischargePort)
        .replace(/\{\{DISCHARGE_PORT_CITY\}\}/g, dischargeCity)
        .replace(/\{\{DISCHARGE_COUNTRY\}\}/g, dischargeCountry)
        .replace(/\{\{CONSIGNEE_NAME\}\}/g, cName)
        .replace(/\{\{CONSIGNEE_ADDRESS\}\}/g, cAddr)
        .replace(/\{\{CONSIGNEE_COUNTRY\}\}/g, cCountry)
        .replace(/\{\{CONSIGNEE_TAX_CODE\}\}/g, cTax)
        .replace(/\{\{CLEARING_AGENT_NAME\}\}/g, agName)
        .replace(/\{\{CLEARING_AGENT_ADDRESS\}\}/g, agAddr)
        .replace(/\{\{SHIPPING_LINE_NAME\}\}/g, lineName)
        .replace(/\{\{VESSEL_VOYAGE\}\}/g, vesselVoyage)
        .replace(/\{\{LETTER_DATE\}\}/g, getMscFormattedDate())
        .replace(/\{\{CMA_DATE\}\}/g, getCmaFormattedDate());
    };

    setRecipientHeader(replaceTokens(template.recipient_header));
    setSalutation(template.salutation || 'Dear Sirs,');
    setSubjectLine(replaceTokens(template.subject_template || ''));
    setBodyText(replaceTokens(template.body_template));
    setClosingText(template.signatory_closing || 'Best regards,');
    setSignatoryTitle(replaceTokens(template.signatory_title || 'MANAGER/DIRECTOR'));
  };

  const handleCarrierChange = (newKey) => {
    setSelectedCarrierKey(newKey);
    applyTemplate(newKey);
    addToast(`Loaded ${templatesList.find(t => t.carrier_key === newKey)?.carrier_name || newKey} letter format`, 'info');
  };

  const handleAgentSelect = (agentLedger) => {
    if (!agentLedger) return;
    setClearingAgentName(agentLedger.name);
    setClearingAgentAddress(agentLedger.address || 'P.O BOX 16589 – 80100');

    // Update body with new agent
    const updatedBody = bodyText
      .replace(new RegExp(clearingAgentName, 'g'), agentLedger.name)
      .replace(new RegExp(clearingAgentAddress, 'g'), agentLedger.address || 'P.O BOX 16589 – 80100');
    setBodyText(updatedBody);
    addToast(`Appointed clearing agent set to ${agentLedger.name}`, 'success');
  };

  // Print Document
  const handlePrint = () => {
    window.print();
  };

  // Copy Plain Text to Clipboard
  const handleCopyText = async () => {
    const isContactCarrier = selectedCarrierKey === 'msc' || selectedCarrierKey === 'hapag';
    const contactLine = isContactCarrier && (consigneeContact || consigneeEmail)
      ? `\n${[consigneeContact ? `TEL: ${consigneeContact}` : '', consigneeEmail ? `EMAIL: ${consigneeEmail}` : ''].filter(Boolean).join(' | ')}`
      : '';

    const fullText = `
${letterheadMode === 'digital' ? `${consigneeName}\n${consigneeAddress}, ${consigneeCountry}${contactLine}\n------------------------------------------------------------\n` : ''}
${recipientHeader}

${salutation}

${subjectLine}

${bodyText}

${closingText}

${consigneeName}
${signatoryTitle}
`.trim();

    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      addToast('Letter of Authority text copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      addToast('Failed to copy text', 'error');
    }
  };

  // Save current template customization to DB
  const handleSaveCustomTemplate = async () => {
    try {
      setSavingTemplate(true);
      const res = await fetch(`/api/masters/loa/templates/${selectedCarrierKey}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          recipient_header: recipientHeader,
          salutation: salutation,
          subject_template: subjectLine,
          body_template: bodyText,
          signatory_closing: closingText,
          signatory_title: signatoryTitle
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast('Carrier template updated and saved successfully!', 'success');
        if (onSaveTemplateSuccess) onSaveTemplateSuccess();
      } else {
        addToast(data.message || 'Failed to save template', 'error');
      }
    } catch (err) {
      addToast('Error saving template: ' + err.message, 'error');
    } finally {
      setSavingTemplate(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '16px'
    }}>
      <div 
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '1240px',
          height: '92vh',
          display: 'flex',
          flexDirection: 'column',
          background: '#ffffff',
          borderRadius: '0px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
          border: '1px solid #cbd5e1'
        }}
      >
        {/* Top Header Bar */}
        <div className="loa-no-print" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 20px',
          background: '#0f172a',
          color: '#ffffff',
          borderBottom: '2px solid #2563eb'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '0px',
              background: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff'
            }}>
              <FileSignatureIcon size={20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.01em' }}>
                  Letter of Authority Generator
                </h3>
                <span className="badge badge-purple" style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                  Consignee Letterhead
                </span>
                <span className="badge badge-emerald" style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
                  B/L: {blRecord?.bl_no || '263198609'}
                </span>
              </div>
              <p style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                Generate official authority &amp; indemnity letters for ocean shipping lines appointing clearing agents.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={handlePrint}
              className="btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                fontSize: '0.85rem',
                fontWeight: 700,
                background: '#2563eb'
              }}
              title="Print directly or save as PDF"
            >
              <Printer size={15} /> Print / Save PDF
            </button>

            <button
              onClick={handleCopyText}
              className="btn-secondary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                fontSize: '0.85rem',
                background: '#334155',
                color: '#ffffff',
                border: '1px solid #475569'
              }}
              title="Copy plain formatted text"
            >
              {copied ? <Check size={15} color="#4ade80" /> : <Copy size={15} />}
              {copied ? 'Copied!' : 'Copy Text'}
            </button>

            <button
              onClick={onClose}
              className="btn-ghost"
              style={{
                padding: '6px 8px',
                color: '#94a3b8',
                cursor: 'pointer'
              }}
              title="Close window"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Main Content Area: Split Controls (Left) & Real-time Live A4 Preview (Right) */}
        <div style={{
          display: 'flex',
          flex: 1,
          overflow: 'hidden',
          background: '#f1f5f9'
        }}>
          {/* Left Control & Configuration Sidebar */}
          <div className="loa-no-print" style={{
            width: '400px',
            minWidth: '380px',
            maxWidth: '420px',
            background: '#ffffff',
            borderRight: '1px solid #cbd5e1',
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
            padding: '16px',
            gap: '16px'
          }}>
            {/* Section 1: Carrier Format Selection */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Ship size={14} color="#2563eb" /> Shipping Line Format
                </label>
                <span className="badge badge-blue" style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
                  Carrier-Specific
                </span>
              </div>

              <select
                value={selectedCarrierKey}
                onChange={(e) => handleCarrierChange(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '0px',
                  border: '1.5px solid #2563eb',
                  background: '#eff6ff',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  color: '#1e40af',
                  cursor: 'pointer'
                }}
              >
                {templatesList.map(t => (
                  <option key={t.carrier_key} value={t.carrier_key}>
                    {t.carrier_name} {t.carrier_key === 'maersk' ? '★ (Mombasa Authority)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Section 2: Consignee Letterhead Details */}
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Building size={13} color="#059669" /> Consignee Letterhead
                </span>

                {/* Letterhead Mode Selector */}
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setLetterheadMode('digital')}
                    style={{
                      padding: '3px 8px',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      background: letterheadMode === 'digital' ? '#2563eb' : '#e2e8f0',
                      color: letterheadMode === 'digital' ? '#ffffff' : '#475569',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                    title="Render digital consignee letterhead at top"
                  >
                    Digital Head
                  </button>
                  <button
                    type="button"
                    onClick={() => setLetterheadMode('preprinted')}
                    style={{
                      padding: '3px 8px',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      background: letterheadMode === 'preprinted' ? '#2563eb' : '#e2e8f0',
                      color: letterheadMode === 'preprinted' ? '#ffffff' : '#475569',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                    title="Blank margin for printing directly onto pre-printed company paper stationery"
                  >
                    Blank Paper Mode
                  </button>
                </div>
              </div>

              {letterheadMode === 'digital' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div>
                    <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Company / Consignee Name</label>
                    <input
                      type="text"
                      value={consigneeName}
                      onChange={(e) => setConsigneeName(e.target.value)}
                      style={{ width: '100%', padding: '6px 8px', fontSize: '0.78rem', fontWeight: 700, border: '1px solid #cbd5e1' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Address &amp; Location</label>
                    <input
                      type="text"
                      value={consigneeAddress}
                      onChange={(e) => setConsigneeAddress(e.target.value)}
                      style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', border: '1px solid #cbd5e1' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Country</label>
                    <input
                      type="text"
                      value={consigneeCountry}
                      onChange={(e) => setConsigneeCountry(e.target.value)}
                      style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', border: '1px solid #cbd5e1' }}
                    />
                  </div>

                  {(selectedCarrierKey === 'msc' || selectedCarrierKey === 'hapag') && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <div>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1e40af' }}>Contact / TEL (MSC &amp; Hapag)</label>
                        <input
                          type="text"
                          value={consigneeContact}
                          onChange={(e) => setConsigneeContact(e.target.value)}
                          placeholder="e.g. +256 700 123 456"
                          style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', border: '1px solid #93c5fd', background: '#eff6ff' }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1e40af' }}>Email (MSC &amp; Hapag)</label>
                        <input
                          type="text"
                          value={consigneeEmail}
                          onChange={(e) => setConsigneeEmail(e.target.value)}
                          placeholder="e.g. info@aafrin.com"
                          style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', border: '1px solid #93c5fd', background: '#eff6ff' }}
                        />
                      </div>
                    </div>
                  )}

                  {selectedCarrierKey === 'cmacgm' && (
                    <div>
                      <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1e40af' }}>Importer / Tax Code (CMA CGM)</label>
                      <input
                        type="text"
                        value={consigneeTaxCode}
                        onChange={(e) => setConsigneeTaxCode(e.target.value)}
                        placeholder="e.g. 1020663504"
                        style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', border: '1px solid #93c5fd', background: '#eff6ff' }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ padding: '8px', background: '#eff6ff', border: '1px dashed #93c5fd', fontSize: '0.72rem', color: '#1e40af' }}>
                  <strong>Pre-Printed Letterhead Paper Mode Active:</strong> A 70mm top margin is reserved so you can print directly onto your company's physical pre-printed letterhead paper stationery.
                </div>
              )}
            </div>

            {/* Section 3: Appointed Clearing Agent */}
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={13} color="#d97706" /> Appointed Clearing Agent
                </span>
              </div>

              {/* Quick Select from Ledgers */}
              {(lookups.ledgers || []).filter(l => l.group_name === 'Shipping Agents' || l.group_name === 'Custom House Agents').length > 0 && (
                <div>
                  <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Quick Select Agent</label>
                  <select
                    onChange={(e) => {
                      const found = (lookups.ledgers || []).find(l => l.id === parseInt(e.target.value));
                      if (found) handleAgentSelect(found);
                    }}
                    defaultValue=""
                    style={{ width: '100%', padding: '5px 8px', fontSize: '0.75rem', border: '1px solid #cbd5e1' }}
                  >
                    <option value="" disabled>-- Select from Ledgers --</option>
                    {(lookups.ledgers || [])
                      .filter(l => l.group_name === 'Shipping Agents' || l.group_name === 'Custom House Agents' || l.name.includes('AFRIASIA'))
                      .map(l => (
                        <option key={l.id} value={l.id}>{l.name} ({l.country || 'Mombasa'})</option>
                      ))
                    }
                  </select>
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Agent Legal Name</label>
                <input
                  type="text"
                  value={clearingAgentName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setClearingAgentName(val);
                  }}
                  style={{ width: '100%', padding: '6px 8px', fontSize: '0.78rem', fontWeight: 700, border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Agent Address / P.O. Box</label>
                <input
                  type="text"
                  value={clearingAgentAddress}
                  onChange={(e) => {
                    const val = e.target.value;
                    setClearingAgentAddress(val);
                  }}
                  style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', border: '1px solid #cbd5e1' }}
                />
              </div>
            </div>

            {/* Section 4: Consignee Official Stamp & Signature */}
            <div style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Stamp size={13} color="#2563eb" /> Consignee Stamp &amp; Signature
                </span>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', fontWeight: 700, color: '#1e40af', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={includeStamp}
                    onChange={(e) => setIncludeStamp(e.target.checked)}
                    style={{ cursor: 'pointer' }}
                  />
                  <span>Include Stamp</span>
                </label>
              </div>

              {includeStamp && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setCustomStampImage(null)}
                      style={{
                        flex: 1,
                        padding: '4px 8px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: !customStampImage ? '#2563eb' : '#f1f5f9',
                        color: !customStampImage ? '#ffffff' : '#475569',
                        border: '1px solid ' + (!customStampImage ? '#2563eb' : '#cbd5e1'),
                        cursor: 'pointer'
                      }}
                    >
                      Official Stamp Box
                    </button>
                    <button
                      type="button"
                      onClick={() => stampInputRef.current?.click()}
                      style={{
                        flex: 1,
                        padding: '4px 8px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        background: customStampImage ? '#2563eb' : '#f1f5f9',
                        color: customStampImage ? '#ffffff' : '#475569',
                        border: '1px solid ' + (customStampImage ? '#2563eb' : '#cbd5e1'),
                        cursor: 'pointer'
                      }}
                    >
                      {customStampImage ? 'Custom Image' : 'Upload Image'}
                    </button>
                    <input
                      type="file"
                      ref={stampInputRef}
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (re) => setCustomStampImage(re.target?.result);
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Section 5: Live Content Fields Editor */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase' }}>
                  Letter Fields &amp; Content
                </label>
                <button
                  type="button"
                  onClick={() => applyTemplate(selectedCarrierKey)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.7rem',
                    color: '#2563eb',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: 700
                  }}
                >
                  <RotateCcw size={11} /> Reset to Defaults
                </button>
              </div>

              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Addressee / Shipping Line Recipient</label>
                <textarea
                  rows={3}
                  value={recipientHeader}
                  onChange={(e) => setRecipientHeader(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', border: '1px solid #cbd5e1', fontFamily: 'var(--font-mono)' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Salutation</label>
                <input
                  type="text"
                  value={salutation}
                  onChange={(e) => setSalutation(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Subject Line (RE:)</label>
                <input
                  type="text"
                  value={subjectLine}
                  onChange={(e) => setSubjectLine(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', fontWeight: 700, border: '1px solid #cbd5e1', color: '#0f172a' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Letter Body Paragraphs</label>
                <textarea
                  rows={6}
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', border: '1px solid #cbd5e1', lineHeight: '1.4' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                <div>
                  <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Closing Valediction</label>
                  <input
                    type="text"
                    value={closingText}
                    onChange={(e) => setClosingText(e.target.value)}
                    style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', border: '1px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b' }}>Signatory Title</label>
                  <input
                    type="text"
                    value={signatoryTitle}
                    onChange={(e) => setSignatoryTitle(e.target.value)}
                    style={{ width: '100%', padding: '6px 8px', fontSize: '0.75rem', fontWeight: 700, border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>
            </div>

            {/* Save Template Customization Button */}
            <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
              <button
                type="button"
                onClick={handleSaveCustomTemplate}
                disabled={savingTemplate}
                className="btn-secondary"
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  padding: '8px',
                  fontSize: '0.78rem'
                }}
              >
                <Save size={14} /> {savingTemplate ? 'Saving Changes...' : 'Save as Default for this Carrier'}
              </button>
            </div>
          </div>

          {/* Right Live Document Preview Viewport (Authentic A4 Paper Layout) */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            background: '#cbd5e1'
          }}>
            {/* A4 Sheet Proportions Indicator */}
            <div className="loa-no-print" style={{
              width: '100%',
              maxWidth: '794px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '8px',
              padding: '0 4px',
              fontSize: '0.72rem',
              color: '#475569',
              fontWeight: 700
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <FileText size={13} color="#2563eb" /> Standard A4 Document (210 × 297 mm)
              </span>
              <span style={{ background: '#e2e8f0', padding: '2px 8px', borderRadius: '0px', color: '#1e293b' }}>
                Single Page Fitted
              </span>
            </div>

            {/* The Actual Printable / Visible A4 Document Container */}
            <div
              ref={printRef}
              className="loa-print-document"
              style={{
                width: '100%',
                maxWidth: '794px', // Standard A4 width at 96 DPI
                minHeight: '1123px', // Standard A4 height at 96 DPI
                maxHeight: '1123px',
                background: '#ffffff',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.15)',
                padding: letterheadMode === 'digital' ? '32px 45px 30px 45px' : '75px 45px 30px 45px',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                fontFamily: '"Times New Roman", Times, Georgia, serif',
                color: '#111827',
                lineHeight: 1.38,
                boxSizing: 'border-box'
              }}
            >
              {/* Consignee Digital Letterhead Header (Only in 'digital' mode) */}
              {letterheadMode === 'digital' && (
                <div className="loa-header-block" style={{ marginBottom: '18px', borderBottom: '2px solid #0f172a', paddingBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <h1 style={{
                        fontSize: '1.25rem',
                        fontWeight: 900,
                        letterSpacing: '0.04em',
                        color: '#0f172a',
                        textTransform: 'uppercase',
                        marginBottom: '3px',
                        fontFamily: 'var(--font-main)'
                      }}>
                        {consigneeName || 'AAFRIN INTERNATIONAL (U) LTD'}
                      </h1>
                      <div style={{ fontSize: '0.82rem', color: '#334155', lineHeight: '1.3', fontFamily: 'var(--font-main)', fontWeight: 600 }}>
                        <div>{consigneeAddress || 'PLOT NO. M424, NTINDA INDUSTRIAL AREA, KAMPALA'}, {consigneeCountry || 'UGANDA'}</div>
                        {(selectedCarrierKey === 'msc' || selectedCarrierKey === 'hapag') && (consigneeContact || consigneeEmail) && (
                          <div style={{ marginTop: '2px', display: 'flex', gap: '14px', flexWrap: 'wrap', fontWeight: 600, color: '#0f172a', fontSize: '0.78rem' }}>
                            {consigneeContact && <span>TEL: {consigneeContact}</span>}
                            {consigneeEmail && <span>EMAIL: {consigneeEmail}</span>}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Emblem Monogram */}
                    <div style={{
                      width: '42px',
                      height: '42px',
                      border: '2px solid #0f172a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 900,
                      fontSize: '1.05rem',
                      color: '#0f172a',
                      fontFamily: 'var(--font-main)',
                      letterSpacing: '1px'
                    }}>
                      {(consigneeName || 'A').slice(0, 2).toUpperCase()}
                    </div>
                  </div>
                </div>
              )}

              {/* Addressee / Recipient Lines */}
              <div className="loa-recipient-block" style={{
                marginBottom: '12px',
                fontSize: '9.8pt',
                fontWeight: 700,
                lineHeight: '1.3',
                whiteSpace: 'pre-line',
                textTransform: 'uppercase'
              }}>
                {recipientHeader}
              </div>

              {/* Salutation */}
              <div style={{ marginBottom: '10px', fontSize: '9.8pt', fontWeight: 600 }}>
                {salutation}
              </div>

              {/* Subject Line (if present) */}
              {subjectLine ? (
                <div className="loa-subject-block" style={{
                  marginBottom: '12px',
                  fontSize: '10pt',
                  fontWeight: 800,
                  textDecoration: 'underline',
                  lineHeight: '1.32'
                }}>
                  {subjectLine}
                </div>
              ) : null}

              {/* Letter Body Paragraphs */}
              <div className="loa-body-block" style={{
                fontSize: '9.5pt',
                textAlign: 'justify',
                whiteSpace: 'pre-line',
                lineHeight: '1.38',
                marginBottom: '16px'
              }}>
                {bodyText}
              </div>

              {/* Complimentary Closing & Signature Block */}
              <div className="loa-signature-block" style={{ marginTop: 'auto', paddingTop: '4px' }}>
                <div style={{ fontSize: '9.8pt', marginBottom: '4px' }}>
                  {closingText}
                </div>

                <div style={{ fontWeight: 800, fontSize: '9.8pt', textTransform: 'uppercase', marginBottom: includeStamp ? '6px' : '35px' }}>
                  FOR {consigneeName || 'AAFRIN INTERNATIONAL (U) LTD'}
                </div>

                {/* Official Consignee Stamp & Signature Display */}
                {includeStamp && (
                  <div style={{ margin: '6px 0 6px 0', position: 'relative', width: '240px' }}>
                    {customStampImage ? (
                      <img
                        src={customStampImage}
                        alt="Consignee Official Stamp & Signature"
                        style={{ maxHeight: '90px', maxWidth: '220px', objectFit: 'contain', display: 'block' }}
                      />
                    ) : (
                      <div style={{ position: 'relative', width: '225px', height: '90px' }}>
                        {/* Royal Blue Rectangular Box Stamp matching attached image */}
                        <div style={{
                          border: '2px solid #163e7c',
                          padding: '4px 6px',
                          textAlign: 'center',
                          color: '#163e7c',
                          fontFamily: '"Times New Roman", Times, Georgia, serif',
                          width: '195px',
                          height: '70px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'center',
                          alignItems: 'center',
                          lineHeight: '1.2',
                          userSelect: 'none',
                          background: 'transparent'
                        }}>
                          <div style={{ fontSize: '8.2pt', fontWeight: 900, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                            {consigneeName || 'AAFRIN INTERNATIONAL ( U ) LTD'}
                          </div>
                          <div style={{ fontSize: '7.2pt', fontWeight: 900, letterSpacing: '0.04em', marginTop: '1px', textTransform: 'uppercase' }}>
                            M424 NTINDA
                          </div>
                          <div style={{ fontSize: '7.2pt', fontWeight: 900, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                            INDUSTRIAL AREA KAMPALA
                          </div>
                          <div style={{ fontSize: '7.2pt', fontWeight: 900, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                            {consigneeCountry || 'UGANDA'}
                          </div>
                        </div>

                        {/* Overlapping Slanted Signature Stroke matching attached image */}
                        <div style={{
                          position: 'absolute',
                          right: '-4px',
                          bottom: '2px',
                          width: '110px',
                          height: '65px',
                          pointerEvents: 'none'
                        }}>
                          <svg viewBox="0 0 160 100" style={{ width: '100%', height: '100%', overflow: 'visible' }}>
                            {/* Main 'Imr' signature loop and swoosh */}
                            <path
                              d="M 20 65 C 28 35, 42 12, 45 45 C 47 68, 52 75, 56 48 C 60 30, 68 62, 74 48 C 80 34, 88 58, 98 42 C 110 25, 130 18, 148 10"
                              fill="none"
                              stroke="#1f2937"
                              strokeWidth="3.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            {/* Long dynamic underline strokes */}
                            <path
                              d="M 30 82 Q 75 58, 140 30 Q 155 24, 162 16"
                              fill="none"
                              stroke="#1f2937"
                              strokeWidth="3.0"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <path
                              d="M 45 88 Q 90 64, 150 36"
                              fill="none"
                              stroke="#1f2937"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Signature Placeholder Line */}
                <div style={{ width: '280px', borderTop: '1px solid #111827', paddingTop: '3px', marginTop: includeStamp ? '3px' : '30px' }}>
                  <div style={{ fontSize: '8.8pt', fontWeight: 800, textTransform: 'uppercase', whiteSpace: 'pre-line', lineHeight: '1.25' }}>
                    {signatoryTitle || 'MANAGER/DIRECTOR'}
                  </div>
                </div>
              </div>

              {/* Footer Note */}
              {letterheadMode === 'digital' && (
                <div style={{
                  marginTop: '16px',
                  paddingTop: '6px',
                  borderTop: '1px solid #e2e8f0',
                  textAlign: 'center',
                  fontSize: '7.5pt',
                  color: '#64748b',
                  fontFamily: 'var(--font-main)'
                }}>
                  This document is an authorized commercial letter of release and authority issued by {consigneeName || 'the importer'}.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Icon Helper
function FileSignatureIcon(props) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 19.5v.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8.5L20 7.5V11" />
      <polyline points="14 2 14 8 20 8" />
      <path d="M18.42 15.61a2.1 2.1 0 1 1 2.97 2.97L15 22h-3v-3l6.42-6.39z" />
    </svg>
  );
}
