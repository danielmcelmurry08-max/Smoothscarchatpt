import type { FormSubmittedEvent } from '@netlify/functions';
import {channels,devices,packs,select} from '../../lib/conversion-dimensions.mjs';

export default {
 formSubmitted({data}: FormSubmittedEvent) {
  const name = data?.['form-name'] || data?.provider_workflow;
  if((name!=='customer-quotes'&&name!=='provider-access')||data.measurement_allowed!=='1')return;
  const sku=data.product==='BioRNA AntiScar'?'antiscar':data.product==='BioRNA-C'?'biorna-c':'unspecified';
  // Never serialize the submission, reference, contact fields, IP, or raw campaign tags.
  console.log(JSON.stringify({type:'smoothscar_conversion',event:'inquiry_success',audience:name==='provider-access'?'provider':'customer',sku,pack:select(data.size,packs),source:select(data.conversion_channel,channels),device:select(data.conversion_device,devices)}));
 }
};
