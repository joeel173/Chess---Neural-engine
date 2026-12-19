import {it} from 'vitest'
import {chunk} from '../depth'
it('paired search, shard 2',()=>chunk(2,6000),1200000)
