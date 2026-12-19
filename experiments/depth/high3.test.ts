import {it} from 'vitest'
import {chunk} from '../depth'
it('paired search, shard 3',()=>chunk(3,6000),1200000)
