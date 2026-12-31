import {notFound} from "next/navigation";
import Observatory from "@/components/observatory";
import {publicEntries} from "@/lib/public-entries";
import {initialReaderProps,generateMetadata as metadataFor} from "@/lib/public-render";

// No request data enters this page. The dynamic fallback uses the same renderer.
export const dynamicParams=false;
export const dynamic="error";
const entries=publicEntries.filter(item=>item.query.page!=="sample");
export function generateStaticParams(){
 return entries.map(({entry})=>({entry}));
}
type Params = Promise<{entry:string}>;
async function resolveEntry(params:Params){
 const {entry}=await params;
 const definition=entries.find(item=>item.entry===entry);
 if(!definition)notFound();
 return definition.query;
}
export async function generateMetadata({params}:{params:Params}){
 return metadataFor({searchParams:resolveEntry(params)});
}
export default async function Reader({params}:{params:Params}){
 return <Observatory publicEntry {...await initialReaderProps(await resolveEntry(params))}/>;
}
