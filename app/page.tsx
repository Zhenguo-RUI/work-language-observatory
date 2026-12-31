import Observatory from "@/components/observatory";
import {SampleReading} from "@/components/sample-reading";
import {PageNotFound} from "@/components/page-not-found";
import {resolvePublicPage} from "@/lib/page-routes";
import {initialReaderProps,type SearchParams} from "@/lib/public-render";
export {generateMetadata} from "@/lib/public-render";

export const dynamic="force-dynamic";

// Non-canonical links (including saved analyses) retain the private response.
export default async function Home({searchParams}:{searchParams:SearchParams}){
 const query=await searchParams,lang=query.lang==="en"?"en":"zh",page=resolvePublicPage(query.page);
 if(!page)return <PageNotFound lang={lang}/>;
 if(page.kind==="sample")return <SampleReading lang={lang}/>;
 return <Observatory {...await initialReaderProps(query)}/>;
}
