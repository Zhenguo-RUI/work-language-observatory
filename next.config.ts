import type {NextConfig} from "next";
import {entryRewrites} from "./lib/public-entries";

const config:NextConfig={
  poweredByHeader:false,
  images:{qualities:[75,85]},
  serverExternalPackages:["@electric-sql/pglite"],
  async rewrites(){
    return {beforeFiles:entryRewrites(),afterFiles:[],fallback:[]};
  },
};
export default config;
