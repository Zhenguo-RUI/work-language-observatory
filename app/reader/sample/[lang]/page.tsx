import {SampleReading} from "@/components/sample-reading";
import {generateMetadata as metadataFor} from "@/lib/public-render";

export const dynamicParams=false;
export const dynamic="error";
export function generateStaticParams(){return [{lang:"zh"},{lang:"en"}]}
type Params = Promise<{lang:"zh"|"en"}>;
export async function generateMetadata({params}:{params:Params}){
 return metadataFor({searchParams:params});
}
export default async function Sample({params}:{params:Params}){
 return <SampleReading lang={(await params).lang}/>;
}
