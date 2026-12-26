import {issueServiceCredential,serviceCredentialId,authenticateServiceCredential,type ServiceCredentialDefinition,type ServiceCredentialPrincipal,type ServiceCredentialRecord} from '@plasius/api/service-credentials';
import common = require('@plasius/api/service-credentials');
const definition:ServiceCredentialDefinition={subject:'inspector',grants:[{queue:'workshop',operations:['claim']}],now:1000,ttlMs:1000};
const issued=issueServiceCredential(definition);
const record:ServiceCredentialRecord=issued.record;
const principal:ServiceCredentialPrincipal|null=authenticateServiceCredential(issued.credential,record,{subject:'inspector',queue:'workshop',operation:'claim',now:1000});
const cjs:typeof issued=common.issueServiceCredential(definition);
const publicId:string|null=serviceCredentialId(cjs.credential);
void principal;void publicId;
