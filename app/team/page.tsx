import { Team } from '@/components/team';
import { teamData } from '@/lib/team';
import { documentsFor } from '@/lib/documents';
import { loadCanon } from '@/lib/canon/load';
import { classManifestFile } from '@/lib/canon/legacy';
export default function Page(){return <Team data={teamData()} docs={documentsFor('all','3')} classes={classManifestFile(loadCanon()).classes}/>;}
